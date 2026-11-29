import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { NextResponse } from "next/server";
import { gradeSchema, requestSchema, targetSchema } from "@/lib/schema";
import { buildRevisionPrompt, buildSystemPrompt, buildUserPrompt } from "@/lib/prompts";
import { findBanned } from "@/lib/voice";

export const runtime = "nodejs";
export const maxDuration = 60;

// Gemini rejects the "$schema" meta key, so drop it.
function jsonSchemaFor(schema: z.ZodType) {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

const FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-flash-latest"];

// Best-effort per-instance rate limit: 8 requests / minute / IP.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 8;
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Server is missing GEMINI_API_KEY." }, { status: 500 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) {
    return NextResponse.json({ error: "Too many runs in one minute. Wait a minute and try again." }, { status: 429 });
  }

  let body;
  try {
    body = requestSchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : "Bad request.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const schema = body.focus === "target" ? targetSchema : gradeSchema;
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (body.pdfBase64) parts.push({ inlineData: { mimeType: "application/pdf", data: body.pdfBase64 } });
  parts.push({ text: buildUserPrompt(body.target, body.text) });

  const ai = new GoogleGenAI({ apiKey });
  const models = [process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean) as string[];

  const config = {
    systemInstruction: buildSystemPrompt(body.mode, body.focus),
    responseMimeType: "application/json",
    responseJsonSchema: jsonSchemaFor(schema),
    temperature: 0.6,
  };

  let lastErr: unknown;
  for (const model of [...new Set(models)]) {
    try {
      const res = await ai.models.generateContent({ model, contents: [{ role: "user", parts }], config });
      let parsed = schema.parse(JSON.parse(res.text ?? ""));

      // One voice-cleanup pass if the model slipped into banned phrasing.
      const hits = findBanned(JSON.stringify(parsed));
      if (hits.length) {
        try {
          const fix = await ai.models.generateContent({
            model,
            contents: [{ role: "user", parts: [{ text: buildRevisionPrompt(JSON.stringify(parsed), hits) }] }],
            config,
          });
          parsed = schema.parse(JSON.parse(fix.text ?? ""));
        } catch {
          // Keep the first answer; a voice slip beats an error.
        }
      }
      return NextResponse.json(parsed);
    } catch (e) {
      lastErr = e;
      const msg = String((e as Error)?.message ?? e);
      // Only fall through to the next model when this one isn't available.
      if (!/not found|404|not supported/i.test(msg)) break;
    }
  }

  console.error("grade failed", lastErr);
  return NextResponse.json(
    { error: "The grader failed on that one. Try again, or paste the text instead of the PDF." },
    { status: 502 }
  );
}
