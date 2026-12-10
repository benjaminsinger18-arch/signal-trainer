// Reads a resume or LinkedIn and guesses the target (industry, job, location). The page fills
// the picker and grades on it; he can change it and grade again.
// Profiles are never logged or stored.
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { NextResponse } from "next/server";
import { INDUSTRIES, LOCATIONS } from "@/lib/targets";
import { recencyBlock } from "@/lib/recency";

export const runtime = "nodejs";
export const maxDuration = 30;

const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash"];

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 10;
}

const requestSchema = z
  .object({ text: z.string().max(400000).optional(), pdfBase64: z.string().max(4_200_000).optional() })
  .refine((r) => (r.text && r.text.trim().length > 40) || r.pdfBase64, { message: "Nothing to read." });

const guessSchema = z.object({
  industryId: z.string().describe(`One id: ${INDUSTRIES.map((i) => i.id).join(", ")}.`),
  job: z.string().describe("Exactly one job from that industry's list."),
  location: z.string().describe(`One of: ${LOCATIONS.join("; ")}. Or his own US city if none fits. Empty string if unknown.`),
});

const SYSTEM = `You read a resume or LinkedIn profile and guess the job he is going for next, as a starting point he will check.
Pick from these lists only:
${INDUSTRIES.map((i) => `- ${i.id} (${i.label}): ${i.jobs.join(" | ")}`).join("\n")}
Locations: ${LOCATIONS.join("; ")}.
How to guess, strongest signal first:
1. A stated goal: an objective, "seeking", "aspiring", "recruiting for", "incoming", "open to" roles, or a headline naming a target.
2. What he does now: his current role (dated Present) counts most, then his latest one or two roles by date. These outweigh everything older. If ROLES, NEWEST FIRST is given, it lists his roles by date; trust its order over the order on the page.
3. Older roles, coursework, projects and his major count much less: what he did 3 years ago is a weak sign of what he does now. Never pick a field only his older roles show when his recent roles point elsewhere.
Startups means a venture-backed private company of any sector, stage or size, unicorns and well-known B2B SaaS companies included; big tech means a public or very large tech company (Google, Microsoft, Amazon, Meta, Apple, Salesforce). If his current or latest role is at a startup, pick startups.
location: the city he is in, studies in or says he is moving to, mapped to the nearest listed metro (Cambridge MA → Boston, Brooklyn → New York City, Palo Alto → San Francisco Bay Area). "Remote" only if he says so. Empty if there's no clue.
Return only JSON that matches the schema.`;

async function pdfText(b64: string) {
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(Buffer.from(b64, "base64")));
    return (await extractText(pdf, { mergePages: true })).text;
  } catch {
    return "";
  }
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Server is missing GEMINI_API_KEY." }, { status: 500 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many runs. Wait a minute." }, { status: 429 });

  let body;
  try {
    body = requestSchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: e instanceof z.ZodError ? e.issues[0]?.message : "Bad request." }, { status: 400 });
  }
  const text = (body.text?.trim() || (body.pdfBase64 ? await pdfText(body.pdfBase64) : "")).slice(0, 20000);
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = text
    ? [{ text: [recencyBlock(text), `PROFILE:\n"""\n${text}\n"""`].filter(Boolean).join("\n\n") }]
    : [{ inlineData: { mimeType: "application/pdf", data: body.pdfBase64! } }, { text: "PROFILE: the attached PDF." }];

  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
  const json = z.toJSONSchema(guessSchema) as Record<string, unknown>;
  delete json.$schema;
  // Stay under the 30s function limit: a slow model gets cut off and the next one tries.
  const end = Date.now() + 26_000;
  for (const model of MODELS) {
    const left = end - Date.now();
    if (left < 3000) break;
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: SYSTEM,
          responseMimeType: "application/json",
          responseJsonSchema: json,
          temperature: 0,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: AbortSignal.timeout(Math.min(12_000, left)),
        },
      });
      const g = guessSchema.parse(JSON.parse(res.text ?? ""));
      const ind = INDUSTRIES.find((i) => i.id === g.industryId) ?? INDUSTRIES.find((i) => norm(i.label) === norm(g.industryId));
      if (!ind) continue;
      const job = ind.jobs.find((j) => norm(j) === norm(g.job));
      if (!job) continue;
      const loc = g.location.trim();
      const location = [...LOCATIONS].find((c) => norm(c) === norm(loc)) ?? (loc.length > 1 && loc.length <= 60 ? loc : "");
      return NextResponse.json({ industry: ind.id, job, location });
    } catch {
      // Next model. Profiles are not logged.
    }
  }
  return NextResponse.json({ error: "Couldn't guess a target." }, { status: 502 });
}
