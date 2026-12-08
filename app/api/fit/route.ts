// "Find your fit": separate from the grader. Takes someone's goals and work style, returns an
// industry, job and city from the ranker's lists. Answers are never logged or stored.
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { NextResponse } from "next/server";
import { FIT_SYSTEM, answered, fitCap, buildFitPrompt, fitRequestSchema, fitResponseSchema, type FitPick } from "@/lib/fit";
import { INDUSTRIES, LOCATIONS } from "@/lib/targets";

export const runtime = "nodejs";
export const maxDuration = 30;

const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash"];

// Best-effort per-instance rate limit: 8 requests / minute / IP, its own counter.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 8;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Only picks that exist in the ranker's lists reach the page.
function valid(p: FitPick, cap: number, extra: string[]): FitPick | null {
  const ind = INDUSTRIES.find((i) => i.id === p.industryId) ?? INDUSTRIES.find((i) => norm(i.label) === norm(p.industryId));
  if (!ind) return null;
  const job = ind.jobs.find((j) => norm(j) === norm(p.job));
  if (!job) return null;
  const city =
    [...LOCATIONS, ...extra].find((c) => norm(c) === norm(p.city)) ?? null;
  if (!city) return null;
  return { ...p, industryId: ind.id, job, city, fit: Math.round(Math.max(0, Math.min(cap, p.fit))), why: p.why.slice(0, 3) };
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Server is missing GEMINI_API_KEY." }, { status: 500 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many runs. Wait a minute." }, { status: 429 });

  let body;
  try {
    body = fitRequestSchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: e instanceof z.ZodError ? e.issues[0]?.message : "Bad request." }, { status: 400 });
  }
  if (answered(body) < 3) return NextResponse.json({ error: "Answer at least 3 questions." }, { status: 400 });

  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
  const json = z.toJSONSchema(fitResponseSchema) as Record<string, unknown>;
  delete json.$schema;
  for (const model of MODELS) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: buildFitPrompt(body) }] }],
        config: {
          systemInstruction: FIT_SYSTEM,
          responseMimeType: "application/json",
          responseJsonSchema: json,
          temperature: 0.4,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: AbortSignal.timeout(20_000),
        },
      });
      const out = fitResponseSchema.parse(JSON.parse(res.text ?? ""));
      // Beyond the list: his own city if he won't move, and places he typed in.
      const extra = [body.move === "No" ? body.city : undefined, ...(body.placesOther ?? "").split(/[,;\n]/)].map((c) => c?.trim()).filter((c): c is string => Boolean(c));
      const picks = [out.top, ...out.alternates].map((p) => valid(p, fitCap(answered(body)), extra)).filter((p): p is FitPick => Boolean(p));
      if (!picks.length) continue; // nothing usable: try the next model
      return NextResponse.json({ top: picks[0], alternates: picks.slice(1, 3) });
    } catch {
      // Try the next model. Answers are not logged.
    }
  }
  return NextResponse.json({ error: "Couldn't come up with suggestions. Try again." }, { status: 502 });
}
