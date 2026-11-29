import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { NextResponse } from "next/server";
import { gradeSchema, requestSchema, targetSchema, type Grade } from "@/lib/schema";
import { buildRevisionPrompt, buildSystemPrompt, buildUserPrompt } from "@/lib/prompts";
import { findBanned } from "@/lib/voice";

export const runtime = "nodejs";
export const maxDuration = 120;

// Gemini rejects the "$schema" meta key, so drop it.
function jsonSchemaFor(schema: z.ZodType) {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

// Tried in order. Overloaded or retired models are skipped fast.
const FALLBACK_MODELS = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-flash-latest", "gemini-3.5-flash-lite"];
const BUDGET_MS = 110_000;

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

  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
  const models = [process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean) as string[];

  const config = {
    systemInstruction: buildSystemPrompt(body.mode, body.focus),
    responseMimeType: "application/json",
    responseJsonSchema: jsonSchemaFor(schema),
    temperature: 0.6,
  };

  const started = Date.now();
  const left = () => BUDGET_MS - (Date.now() - started);

  let lastErr: unknown;
  for (const model of [...new Set(models)]) {
    if (left() < 15_000) break;
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: { ...config, abortSignal: AbortSignal.timeout(Math.min(45_000, left())) },
      });
      let parsed = schema.parse(JSON.parse(res.text ?? ""));

      // One voice-cleanup pass if the model slipped into banned phrasing.
      const hits = findBanned(JSON.stringify(parsed));
      if (hits.length && left() > 30_000) {
        try {
          const fix = await ai.models.generateContent({
            model,
            contents: [{ role: "user", parts: [{ text: buildRevisionPrompt(JSON.stringify(parsed), hits) }] }],
            config: { ...config, abortSignal: AbortSignal.timeout(Math.min(40_000, left() - 5_000)) },
          });
          parsed = schema.parse(JSON.parse(fix.text ?? ""));
        } catch {
          // Keep the first answer; a voice slip beats an error.
        }
      }
      if ("benBenchmark" in parsed) {
        // Facts about Ben stay exact: drop embellishments the model likes to add.
        const g = parsed as Grade;
        g.benBenchmark.hype = g.benBenchmark.hype.replace(/\s*\b(single-handedly|singlehandedly|all by himself)\b/gi, "");
      }
      return NextResponse.json(parsed);
    } catch (e) {
      lastErr = e;
      const msg = String((e as Error)?.message ?? e);
      console.warn(`model ${model} failed:`, msg.slice(0, 200));
      // A malformed request fails on every model, so stop. Anything else, try the next one.
      if (/"code":\s*400|INVALID_ARGUMENT/.test(msg)) break;
    }
  }

  console.error("grade failed", lastErr);
  return NextResponse.json(
    { error: "The grader failed on that one. Try again, or paste the text instead of the PDF." },
    { status: 502 }
  );
}
