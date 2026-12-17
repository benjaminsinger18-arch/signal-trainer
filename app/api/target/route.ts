// Reads a resume or LinkedIn and guesses the target (industry, job, niche, location). The page
// fills the picker and grades on it; he can change it and grade again. Every level can be
// "other" with his own words when no listed option fits.
// Profiles are never logged or stored.
import { profileOnly } from "@/lib/linkedin";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { NextResponse } from "next/server";
import { HR_JOB, INDUSTRIES, LOCATIONS } from "@/lib/targets";
import { nichesFor } from "@/lib/niches";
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
  industryId: z.string().describe(`One id: ${INDUSTRIES.map((i) => i.id).join(", ")}, or "other" when none fits.`),
  industryOther: z.string().describe('Only when industryId is "other": the industry in 1 to 3 words (e.g. "Staffing", "Law", "Hospitality"). Else empty.'),
  job: z.string().describe("Exactly one job from that industry's list, or his job in 1 to 4 words when none fits."),
  niche: z.string().describe("Exactly one niche from that job's niche list, or his niche in 1 to 4 words when none fits. Empty if unclear."),
  location: z.string().describe(`One of: ${LOCATIONS.join("; ")}. Or his own US city if none fits. Empty string if unknown.`),
});

const SYSTEM = `You read a resume or LinkedIn profile and guess the job he is going for next, as a starting point he will check.
Pick from these lists when one truly fits. Never swap his function for a different one that is listed: when his kind of work isn't on the list, type it (job "Registered Nurse", "Corporate Lawyer", "Pilot", "Chef"). When his kind of employer isn't an industry here, use industryId "other" with industryOther (a law firm is "Law", a hotel is "Hospitality"). A niche he fits that isn't listed is typed too.
${INDUSTRIES.map((i) => `- ${i.id} (${i.label}): ${i.jobs.map((j) => { const n = nichesFor(i.id, j); return n.length ? `${j} [niches: ${n.join("; ")}]` : j; }).join(" | ")}`).join("\n")}
Function first: recruiters, sourcers, talent acquisition, recruiting coordinators, HR, people ops and HR business partners are ${HR_JOB}, in whatever industry they work. Never sales, GTM or business development, even when they talk about pipeline, quotas, closing candidates or offers. A tech recruiter at a tech company is ${HR_JOB} with a niche like Technical Recruiting.
Researchers are a research job (Research (AI, UX, Market), Academic Research, Research & Development, Research & Insights, Policy & Research, Equity Research), whichever fits their field.
Teachers, professors, lecturers, school and university staff are education.
The job is what his current title says he does. Pick a listed job only when it names that work; otherwise type his title (a systems engineer is "Systems Engineering", not Mechanical). The pick must be one his current role fits squarely.
Industry is what his current employer sells or does: a publisher or magazine company is media, a hospital is healthcare, a retailer or brand (Home Depot, Target, Nike) is consumer, a state or federal department is public, the military or a government agency is public, a school is education. Big tech only for large, well-known tech companies. If you don't know the employer, read the whole page for what it does: its posts and reposts, product names, team names (a company whose posts are about a magazine, app or show is media). Only if that's unclear too, use other with the sector words the profile gives.
Industry comes from the employer of his current or latest role in his own function, internships included: an HR intern at a food company is consumer. Use "Staffing" only when the employer is a staffing or search agency by name. Side and survival jobs outside his function (dishwashing, retail floor, serving) never set the industry or job, and a part-time, evening or weekend role never outranks his summary and main full-time career. If no role in his function names an employer sector, pick the industry his studies or stated goal name; if none do, pick consulting for business functions (HR, finance, operations), else the closest sector his coursework points to.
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
// Typed words from the model: short, plain, no list syntax.
const own = (s: string, max: number) => {
  const t = s.replace(/["\[\]{}<>]/g, "").replace(/\s+/g, " ").trim();
  return t.length >= 2 && t.length <= max && !/^(other|none|n\/a|unknown)$/i.test(t) ? t : "";
};
// Recruiters and HR people say pipeline, quota and close: never let that read as sales.
// Looks at the top of the profile (headline, current role), where his own title is.
const PEOPLE_ROLE = /\b(recruit(er|ers|ing)|sourcer|talent (acquisition|sourc\w*|partner|scout)|human resources|hr (generalist|business partner|manager|coordinator|specialist)|hrbp|people (ops|operations|partner|team)|head of people)\b/i;
const SALES_JOB = /\b(gtm|sales|business development|partnerships)\b/i;
// A headline or title line that leads with a sales function ("GTM & Operations at X"): that is his
// job, even when side projects or posts about AI pull the model toward Product or Ops.
const LEADS_SALES = /^(gtm|go[- ]to[- ]market|sales|business development|partnerships|account executive|sdr|bdr)\b/i;
const SALES_PICK = /^(gtm\b|sales$|business development$|partnerships\b)/i;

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
  // LinkedIn side panels (other people) change every load and must not steer the guess.
  const text = profileOnly(body.text?.trim() || (body.pdfBase64 ? await pdfText(body.pdfBase64) : "")).slice(0, 20000);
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
      // "Healthcare" typed as other is still the healthcare industry.
      const match = (x: string) => (norm(x).length > 2 ? INDUSTRIES.find((i) => i.id === x || norm(i.label) === norm(x) || norm(i.label).startsWith(norm(x))) : undefined);
      const ind = match(g.industryId) ?? match(g.industryOther);
      const industry = ind?.id ?? own(g.industryOther || g.industryId, 40);
      if (!industry) continue;
      const jobs = ind?.jobs ?? [];
      let job = jobs.find((j) => norm(j) === norm(g.job)) ?? own(g.job, 50);
      if (!job) continue;
      const top = text.slice(0, 1500);
      const people = PEOPLE_ROLE.test(top) && (SALES_JOB.test(job) || !jobs.includes(job));
      if (people) job = HR_JOB;
      const lead = text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 6);
      const salesJob = jobs.find((j) => SALES_PICK.test(j));
      let swapped = false;
      if (!people && salesJob && !SALES_JOB.test(job) && lead.some((l) => LEADS_SALES.test(l))) {
        job = salesJob;
        swapped = true;
      }
      const niches = nichesFor(ind?.id, job);
      let niche = niches.find((n) => norm(n) === norm(g.niche)) ?? (people || swapped ? "" : own(g.niche, 50));
      if (people && !niche) niche = /\btechnical|engineer/i.test(top) ? "Technical Recruiting" : /\bsourc/i.test(top) ? "Sourcing" : /\brecruit/i.test(top) ? "Full-Cycle Corporate Recruiting" : "";
      if (niche && !niches.includes(niche) && niches.length && ind && niche.length > 30) niche = "";
      const loc = g.location.trim();
      const location = [...LOCATIONS].find((c) => norm(c) === norm(loc)) ?? (loc.length > 1 && loc.length <= 60 ? loc : "");
      return NextResponse.json({ industry, job, niche, location });
    } catch {
      // Next model. Profiles are not logged.
    }
  }
  return NextResponse.json({ error: "Couldn't guess a target." }, { status: 502 });
}
