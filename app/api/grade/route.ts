import { GoogleGenAI, ThinkingLevel, type GenerateContentResponseUsageMetadata } from "@google/genai";
import { z } from "zod";
import { NextResponse } from "next/server";
import { detectKind } from "@/lib/detect";
import { peerBlock, peerProfile, readStage, yearsOut } from "@/lib/stage";
import { marketFor, socFor } from "@/lib/markets";
import { emptyRoles, recencyFact } from "@/lib/recency";
import { nicheBlock } from "@/lib/niches";
import { citation, cohortFor, factsBlock, fieldShift, stageKey } from "@/lib/benchmarks";
import { onetTerms } from "@/lib/onet";
import { aboutSchema, partsFor, pillarOf, proofSchema, requestSchema, visualsSchema, type Grade, type Mode, type Part, type TargetGrade, type Visuals, type About } from "@/lib/schema";
import { aiHit, aiPhrases } from "@/lib/ai-language";
import { buildBenchmarkPrompt, buildAboutPrompt, buildFitPrompt, buildProofPrompt, buildSystemPrompt, buildUserPrompt } from "@/lib/prompts";
import { craftReport, inText } from "@/lib/checks";
import { askGateway, GATEWAY_FILES, GATEWAY_MODEL, GATEWAY_WRITER, onGateway } from "@/lib/gateway";
import { ABOUT_SHARE, ABOUT_TRAITS, aboutScore, A_GRADE, stageFactor, EMPTY_ROLES_CAP, UNPLACED_CAPS, NO_CHANGE_PROOF_CAP, NEW_FUNCTION_CAP, NEW_FUNCTION_YEARS, NEW_FUNCTION_MAX_YEARS, EARLY_MAX_OUT, EARLY_MAX_FN, EARLY_PROOF, EARLY_BASE, EARLY_PER_YEAR, STALE_PROOF, STALE_YEARS, ELITE_PILLAR, ELITE_VET_YEARS, ELITE_VET_CUT, TENURE_CAP, TENURE_ELITE, TENURE_PILLARS, TENURE_YEARS, checkMove, checksWeight, SKILLS_SHARE, DISPUTABLE, KEEP_AT, KEEP_FLOOR, KEEP_FROM, MIN_GAIN, PILLARS, fitFactor, steadyFit, letter, trackFactor } from "@/lib/pillars";
import { INDUSTRIES, targetBlock } from "@/lib/targets";
import type { KeywordHit, Place } from "@/lib/linkedin";
import { factLines, parseResume, resumeKeywordCoverage, resumePlaces } from "@/lib/resume";
import { isPageChrome, keywordCoverage, parseLinkedIn, profileOnly } from "@/lib/linkedin";
import { measureLayout, type Layout } from "@/lib/layout";
import { measuredPillars } from "@/lib/measures";
import { suiteCovers } from "@/lib/suites";
import { markedLines } from "@/lib/marks";

export const runtime = "nodejs";
export const maxDuration = 60;

// Gemini rejects the "$schema" meta key, so drop it.
// An About trait at this score or more needs no edit.
const KEEP_ABOUT = 80;
// Humanity under this: the About reads like a resume.
const ABOUT_STIFF = 50;
function jsonSchemaFor(schema: z.ZodType) {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

// Tried in order. Lite models answer in ~2s; the bigger ones are slow and often overloaded.
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash"];
// LinkedIn answers are longer (headline options, About opening, search terms): ~12-18s.
// Each grade is split into two half-size calls (~5-9s each), so 20s per call is plenty.
const PER_CALL_MS = 20_000;
// The two long answers (plan, scores) can take over 20s when Google is slow. Cutting them off and
// starting over never finished, so they may run on while the hedge asks a second time.
const LONG_CALL_MS = 45_000;
const LONG = new Set(["plan", "scores"]);
// The backup model starts writing within 2s and never pauses 2s (12 timed calls), but some
// calls hang at Google. Silent this long = stuck: ask again while the first keeps running.
const STALL_MS = 4_000;
const MAX_ASKS = 4;
// LinkedIn photo and banner. Only LinkedIn's own image host is fetched, never any other URL.
const IMAGE_HOST = /^https:\/\/media\.licdn\.com\//;
async function loadImage(url: string | undefined) {
  if (!url || !IMAGE_HOST.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5_000), redirect: "error" });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png|webp|gif)/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 5_000_000) return null;
    return { mimeType: type.split(";")[0], data: buf.toString("base64") };
  } catch {
    return null;
  }
}

// Wait this long for the first fast model before also asking the second one. Short answers
// (fit, benchmark, skill proof, photo) come back in ~3-5s, so a slow one is stuck: ask again sooner.
const HEDGE_MS = 15_000;
const HEDGE_SHORT_MS = 7_000;
const SHORT = new Set(["fit", "benchmark", "proof", "visuals", "about"]);

// Gemini says it's overloaded or we're over the rate limit: worth waiting and retrying.
function isBusy(e: unknown) {
  const x = e as { status?: number; message?: string };
  return x?.status === 429 || x?.status === 503 || /RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|\b429\b|\b503\b/i.test(String(x?.message ?? ""));
}
// Grades alone when the lead model's free day is used up. It has its own daily quota and scores
// about 5 points lower on average (up to 12 off, random10), so its grades are labeled and never saved.
const BACKUP_MODEL = "gemini-3.1-flash-lite";
// Models whose free day is known to be used up, and when each resets: skipped until then.
const outUntil = new Map<string, number>();
const isOut = (model: string) => Date.now() < (outUntil.get(model) ?? 0);
// The free quota for the whole day is gone: nothing works until it resets, so don't retry.
function isDaily(e: unknown): boolean {
  if (e instanceof AggregateError) return e.errors.some(isDaily);
  return /PerDay|per day|free credit unavailable/i.test(String((e as { message?: string })?.message ?? ""));
}
// Over the per-minute limit: Google says how long to wait ("Please retry in 6.6s").
const retryIn = (e: unknown) => {
  const m = String((e as { message?: string })?.message ?? "").match(/retry (?:in|after) ([\d.]+)s/i);
  return m && !isDaily(e) ? Number(m[1]) * 1000 : null;
};
// Google resets daily quotas at midnight Pacific.
function nextReset() {
  const [h, m, s] = new Date().toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles", hour12: false }).split(":").map(Number);
  return new Date(Date.now() + (86_400 - ((h % 24) * 3600 + m * 60 + s)) * 1000).toISOString();
}
function describe(e: unknown) {
  const x = e as { status?: number; name?: string; message?: string };
  return `${x?.status ?? x?.name ?? "error"}${isDaily(e) ? " (daily quota)" : ""}: ${String(x?.message ?? e).slice(0, 120)}`;
}
const BUDGET_MS = 55_000;


// Overall = model judgment on five pillars, anchored by rule checks the model can't move,
// then scaled by target fit. Weights live in lib/pillars.ts.
// Search terms are skills only: titles, functions and industries aren't skills he can list.
const TITLE_WORD = /\b(analyst|associate|consultant|manager|director|engineer|specialist|representative|rep|executive|intern|coordinator|officer|vp|head|lead|founder|partner|banker|trader|developer|scientist|designer|recruiter)s?\b/i;
const LABELS = new Set(INDUSTRIES.flatMap((i) => [i.label, ...i.jobs]).map((l) => l.toLowerCase()));
const isSkill = (t: string) => !TITLE_WORD.test(t) && !t.includes("&") && !LABELS.has(t.trim().toLowerCase());

// "They have, you don't yet" items his profile already proves: [what the item claims, what proves it].
const PROOF: [RegExp, RegExp][] = [
  [
    /\b(side project|software|ai|app|tool|product|saas|agent)\b/i,
    /\b(built|launched|shipped|created|developed|co-?founded|founded|released)\b[^.\n]{0,80}\b(ai|app|software|tool|platform|website|agent|agents|product|widget|saas|bot)\b|\b(ai|app|software|tool|platform|agent|widget|bot)\b[^.\n]{0,60}\b(built|launched|shipped|created|developed)\b/i,
  ],
  [/\b(founded|started|launched) (a |an |his own )?(company|startup|business|venture)\b|\bfounder\b/i, /\b(co-?)?found(er|ed)\b/i],
  [/\bcertif/i, /\bcertif/i],
  [/\b(published|publication|paper)\b/i, /\b(published|publication|journal)\b/i],
];
function alreadyHas(item: string, text: string) {
  if (!text) return false;
  return PROOF.some(([claim, proof]) => claim.test(item) && proof.test(text));
}

// A section's score is the profile's ceiling minus what its fix is worth. The model rated parts
// 0-25 and almost always said 25 (or 20), so sections read 100 under a 77 and one bullet cost 20.
// Ceiling: a section with nothing to change sits a little above the overall, never at 100 under a C.
// Each section's ceiling comes from the pillars it shows, so sections with nothing to change
// still differ (Education follows Intelligence, Experience follows Signal/Agency/Ownership).
const SECTION_PILLARS: Record<Mode, [RegExp, string[]][]> = {
  resume: [
    [/header|contact/i, ["presentation"]],
    [/skill|award|honor|certif|interest/i, ["intelligence", "presentation"]],
    [/education|course/i, ["intelligence"]],
    [/project|leader|activit|volunteer|research/i, ["agency", "ownership"]],
    [/experience|work|employment/i, ["signal", "agency", "ownership"]],
  ],
  linkedin: [
    [/headline/i, ["hook", "findability"]],
    [/about|summary/i, ["hook", "story"]],
    [/experience|project/i, ["proof"]],
    [/education|honor|award|certif|recommend|licen/i, ["credibility"]],
    [/skill/i, ["findability"]],
  ],
};
function sectionScores(g: Grade, mode: Mode) {
  const raw = g.overall.raw ?? g.overall.score;
  g.sections = g.sections.map((x) => {
    const keys = SECTION_PILLARS[mode].find(([re]) => re.test(x.name))?.[1];
    const base = keys ? keys.reduce((s, k) => s + pillarOf(g, k).score, 0) / keys.length : raw;
    // A section with nothing to change sits a little above its pillars, never at 100 under a C.
    const ceiling = 100 - Math.round((100 - base) * 0.6);
    const score = Math.max(0, ceiling - Math.round(x.gain ?? 0));
    // "No changes needed" under 90 would contradict the score.
    return { ...x, score, fix: score < 90 && /^no changes needed\.?$/i.test(x.fix) ? "" : x.fix };
  });
}

// Results the model wrote that aren't in his text: an endorsement, approval, pilot or sale he never
// mentioned is made up, even without a number. Bracketed text is a question for him, so it's fine.
const CLAIMS = [
  /\bendors/i, /\bapprov/i, /\badopt/i, /\bpilot/i, /\bunanimous/i, /\brolled out\b/i, /\bimplemented by\b/i,
  /\bfunded\b/i, /\bawarded\b/i, /\bwon\b|\bwinning\b/i, /\bpromot(ed|ion)\b/i, /\bsecured\b/i, /\bselected\b/i,
  /\bpublished\b/i, /\bcited\b/i, /\bsold\b/i, /\bsigned\b/i, /\bclosed\b(?!-)/i, /\bpraised\b/i, /\brecogni[sz]ed\b/i,
  /\breduc(e|ed|es|ing|tion)\b/i, /\bincreas/i, /\bstreamlin/i, /\bimprov/i, /\bboost/i, /\bsav(ed|ing)\b/i, /\bgrew\b|\bgrowing\b/i,
  /\bdr(ove|iving)\b/i, /\bgenerat(ed|ing)\b/i, /\boptimi[sz]/i, /\bprojected\b/i, /\baccelerat/i, /\bcut(ting)?\b/i,
  /\bused (to|by)\b/i, /\bresult(ed|ing) in\b/i, /\bled to\b/i, /\binform(ed|ing)\b/i, /\binfluenc/i, /\bshaped\b/i,
  // Award tiers he never wrote: "a Cannes Lions" must not become "Cannes Lions Grand Prix".
  /\bgrand prix\b/i, /\b(gold|silver|bronze|platinum)\b/i, /\bwinner\b/i, /\bfinalist\b/i, /\bshortlist/i, /\bhonou?rable mention\b/i,
  /\b(1st|2nd|3rd|first|second|third)[- ]place\b/i, /\bchampion/i, /\btop \d+%/i, /\bgrand prize\b/i, /\bbest in show\b/i,
];
// Tools he never mentioned are made up too.
const TOOLS = /\b(python|sql|postgres(ql)?|mysql|docker|kubernetes|aws|azure|gcp|react|java(script)?|typescript|tableau|power ?bi|excel|salesforce|hubspot|kafka|spark|api|microservices?|figma|jira|alteryx|stata|matlab|looker|snowflake|dbt|airflow|git(hub)?|node(\.js)?|c\+\+|go(lang)?|rust|swift)\b/gi;
function inventsTool(after: string, plain: string) {
  const open = after.replace(/\[[^\]]*\]/g, " ");
  return [...open.matchAll(TOOLS)].some((m) => !new RegExp(`\\b${m[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(plain));
}
// A rewrite keeps his activity: at least a third of the line's words survive.
function sameWork(before: string, after: string) {
  const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.slice(0, 5)));
  const b = words(before);
  if (!b.size) return true;
  const a = words(after);
  return [...b].filter((w) => a.has(w)).length / b.size >= 0.34;
}
// Same word family counts as his: "closing deals" covers "Closed $40K in deals".
const family = (w: string) => w.toLowerCase().replace(/(ing|ed|es|s|ion|tion|ment)$/, "").replace(/e$/, "").slice(0, 5);
function inventsClaim(after: string, plain: string) {
  if (!plain || !after) return false;
  if (inventsTool(after, plain)) return true;
  // Only a question in brackets excuses the words before it ("influencing [which decision?]").
  // "[N teams]" or "[X%]" is a number to fill, so "adopted by [N teams]" is still a claim.
  const open = after
    .replace(/(\S+\s+){0,2}\[(what|which|who|how|whether)\b[^\]]*\]/gi, " ")
    .replace(/\[[^\]]*\]/g, " ");
  const mine = new Set((plain.match(/[a-z]{3,}/gi) ?? []).map(family));
  return CLAIMS.some((re) => {
    const m = open.match(re);
    return m && !re.test(plain) && !m[0].split(/\s+/).every((w) => mine.has(family(w)));
  });
}

function scoreOverall(g: Grade, mode: Mode, careerYears: number | null = null, rules: { noLift: boolean; newFunction: boolean; earlyCap?: number } = { noLift: false, newFunction: false }, aiPercent = 0) {
  const pillars = PILLARS[mode];
  const years = (g.fit as { years?: number } | undefined)?.years;
  // Pillars already in the elite band (before any cap) prove the work: no tenure cap.
  const weight = pillars.reduce((s, p) => s + p.weight, 0);
  const elite = pillars.reduce((s, p) => s + pillarOf(g, p.key).score * p.weight, 0) / weight >= TENURE_ELITE;
  // Elite skips the cap only early in a career: someone with years elsewhere who is new to this
  // function is capped however strong the page looks (a career changer read as elite).
  const short = years !== undefined && years < TENURE_YEARS && (!elite || (careerYears ?? 0) >= 3);
  if (short)
    for (const k of TENURE_PILLARS) {
      const p = pillars.some((x) => x.key === k) ? pillarOf(g, k) : null;
      if (p && p.score > TENURE_CAP) p.score = TENURE_CAP;
    }
  let total = pillars.reduce((s, p) => s + pillarOf(g, p.key).score * (p.weight / 100), 0);
  if (mode === "linkedin") {
    // LinkedIn: the pillars are the grade; the checks move it up or down from there. Blending
    // them in as 10% meant perfect checks lifted an 89 to 90 at most.
    const base = (total * 100) / weight;
    const y = careerYears ?? 0;
    const move = g.craft ? checkMove(g.craft.score, base) : 0;
    total = (base + (rules.noLift ? Math.min(0, move) : move)) * stageFactor(y);
    // Veterans: typical Proof after 15+ years takes the stage cut again; a 20+ year profile with
    // every pillar in the elite band keeps its average less a gentler cut.
    if (y >= STALE_YEARS && pillarOf(g, "proof").score <= STALE_PROOF) total *= stageFactor(y);
    if (y >= ELITE_VET_YEARS && pillars.every((p) => pillarOf(g, p.key).score >= ELITE_PILLAR))
      total = Math.max(total, base * (1 - (ELITE_VET_CUT * Math.min(y, 25)) / 25));
    // 6+ years in and new to this function: the earlier career doesn't prove this job.
    if (rules.newFunction) total = Math.min(total, NEW_FUNCTION_CAP);
    if (rules.earlyCap !== undefined) total = Math.min(total, rules.earlyCap);
  } else {
    // No text to run checks on (scanned PDF): that weight goes to the last pillar (Presentation).
    const fallback = pillarOf(g, pillars[pillars.length - 1].key).score;
    total += (g.craft ? g.craft.score : fallback) * (checksWeight(mode) / 100);
  }
  // A short track record in this function tops out at a B+, however polished the page.
  total = Math.max(0, Math.min(short ? TENURE_CAP : 100, total));
  // AI language in the About: up to AI_HIT_MAX points, scaled by how much of it reads as AI.
  total = Math.max(0, total - aiHit(aiPercent));
  // Unscaled, kept so a re-aim can rescale it with the new fit.
  g.overall.raw = Math.round(total);
  // One chain: the shown decimal, the whole score and the letter all come from the same number,
  // so a one-line edit that moves a pillar a point still shows.
  g.overall.rawExact = total;
  const able = mode === "resume" ? pillarOf(g, "intelligence").score : undefined;
  g.overall.exact = g.fit ? total * trackFactor(years, able, (g.fit as { knownEmployer?: boolean }).knownEmployer) * fitFactor(g.fit.score) : total;
  g.overall.score = Math.round(g.overall.exact);
  g.overall.grade = letter(g.overall.score);
}

// A number the model wrote that isn't in his profile is a guess: bracket it so he fills in the real one.
const NUM = /(?<![\[\w$])(\$?\d[\d,]*(?:\.\d+)?\s?(?:%|[kKmMbB]\b|x\b)?)(?![\w\]])/g;
// "$12K" and "12" are different claims, so compare number + unit.
const norm = (m: string) => m.replace(/[$,\s]/g, "").toLowerCase();
function bracketGuesses(s: string, plain: string) {
  if (!plain) return s;
  const have = new Set([...plain.matchAll(NUM)].map((m) => norm(m[1])));
  return s.replace(NUM, (m) => (have.has(norm(m)) ? m : `[${m.trim()}]`));
}

// A skill he shows without naming it counts where the model's quote really is ("Built a DCF" in
// a work line shows Financial Modeling in Experience; "Predictive Business Analytics" coursework
// shows Data Analytics in Skills). A quote that isn't on his profile counts for nothing.
type Proof = { term: string; quote: string };
const quoteKey = (q: string) => q.trim().replace(/^["“'‘]+|["”'’.…]+$/g, "").replace(/\s*(\.\.\.|…)$/, "");
function withProof(hits: KeywordHit[], g: object, places: Partial<Record<Place, string>>): KeywordHit[] {
  const proofs = ((g as { skillProof?: Proof[] }).skillProof ?? []).map((p) => ({ ...p, quote: quoteKey(p.quote) })).filter((p) => p.quote.length >= 8);
  return hits.map((k) => {
    if (k.in.length) return k;
    for (const p of proofs.filter((x) => x.term.trim().toLowerCase() === k.term.trim().toLowerCase())) {
      const at = (Object.keys(places) as Place[]).filter((pl) => inText(p.quote, places[pl] ?? ""));
      if (at.length) return { ...k, in: at, proof: p.quote };
    }
    return k;
  });
}
function linkedinPlaces(li: NonNullable<ReturnType<typeof parseLinkedIn>>, headline: string | null): Partial<Record<Place, string>> {
  return { headline: headline ?? "", about: li.about, experience: li.experience, skills: [...li.skills, li.certifications].join("\n") };
}

// The job a line belongs to (header + its bullets), so a rewrite can't borrow "15%" from another
// job. Uses the resume parser, which handles wrapped bullets and odd bullet glyphs.
function entryOf(before: string, plain: string) {
  if (!before || !plain) return plain;
  const line = before.replace(/^\s*[•●▪◦■\-–*·➢►\uf0b7o]\s+/, "").trim();
  const hit = parseResume(plain).entries.find((x) => x.bullets.some((b) => inText(line, b) || inText(b, line)) || inText(line, x.bullets.join(" ")));
  return hit ? [...hit.header, ...hit.bullets].join("\n") : plain;
}

// A suggested Skills line may only name tools already on his resume.
function honestSkills(after: string, plain: string, before?: string) {
  const m = after.match(/^((?:technical\s+)?skills|technical|tools)\s*:\s*(.+)$/i);
  if (!m || !plain) return after;
  const items = m[2].replace(/\.$/, "").split(/\s*[,;]\s*/).filter(Boolean);
  const kept = items.filter((t) => inText(t.replace(/\(.*?\)/g, "").trim(), plain) || suiteCovers(t.replace(/\(.*?\)/g, "").trim(), plain));
  // A Skills line shorter than the one he has isn't a fix.
  const had = before?.split(":").slice(1).join(":").split(/\s*[,;]\s*/).filter(Boolean).length ?? 0;
  return kept.length && kept.length >= had ? `${m[1]}: ${kept.join(", ")}` : "";
}

async function pdfText(b64: string): Promise<{ text: string; pages: number | null; layout: Layout | null }> {
  try {
    const { extractText, extractTextItems, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(Buffer.from(b64, "base64")));
    const { totalPages, text } = await extractText(pdf, { mergePages: true });
    // Where the text sits on each page, for the blank-space check.
    let layout: Layout | null = null;
    try {
      const { items } = await extractTextItems(pdf);
      const sizes = await Promise.all(
        Array.from({ length: totalPages }, async (_, i) => (await pdf.getPage(i + 1)).getViewport({ scale: 1 }))
      );
      layout = measureLayout(items.map((page, i) => ({ width: sizes[i].width, height: sizes[i].height, items: page })));
    } catch (e) {
      console.warn("pdf layout failed", String(e).slice(0, 200));
    }
    return { text, pages: totalPages, layout };
  } catch (e) {
    console.warn("pdf text failed", String(e).slice(0, 200));
    return { text: "", pages: null, layout: null };
  }
}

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
    return NextResponse.json({ error: "Too many runs. Wait a minute." }, { status: 429 });
  }

  let body;
  try {
    body = requestSchema.parse(await req.json());
    // Same profile, same text: drop LinkedIn's changing side panels before anything reads it.
    if (body.mode === "linkedin" && body.text) body.text = profileOnly(body.text);
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : "Bad request.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const mode = body.mode;
  const calls = partsFor(mode, body.focus);

  // Photo and banner: fetch what the bookmarklet pointed at, or use the screenshot. "none"
  // means the bookmarklet saw there isn't one, which needs no model to score.
  const wantVisuals = mode === "linkedin" && body.focus === "full";
  const sent: { photo?: string; banner?: string } = body.images ?? {};
  const location: string | undefined = body.location || undefined;
  const market = marketFor(body.industry, body.job, location);
  // Real numbers on who got this job, when a study covers it (lib/benchmarks.ts).
  const cohort = cohortFor(body.industry, body.job);
  // The job's real titles and in-demand tools from O*NET, for the LinkedIn search terms.
  const onet = mode === "linkedin" ? onetTerms(socFor(body.industry, body.job), body.job) : null;
  const shot = wantVisuals && body.screenshotBase64 ? { mimeType: "image/jpeg", data: body.screenshotBase64 } : null;
  const [photoImg, bannerImg] = wantVisuals && !shot ? await Promise.all([loadImage(body.images?.photo), loadImage(body.images?.banner)]) : [null, null];
  const visualParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (shot) visualParts.push({ text: "SCREENSHOT of the top of his profile (rate the photo and banner in it):" }, { inlineData: shot });
  if (photoImg) visualParts.push({ text: "PHOTO:" }, { inlineData: photoImg });
  if (bannerImg) visualParts.push({ text: "BANNER:" }, { inlineData: bannerImg });
  if (visualParts.length) {
    visualParts.push({
      text: `TARGET DIRECTION: ${body.target}\n${
        shot
          ? "From the screenshot, rate BOTH. Never return null: if there's no photo or only a silhouette, photo.present is false; if the banner is LinkedIn's default or missing, banner.present is false."
          : `Given: ${photoImg ? "photo" : "no photo"}, ${bannerImg ? "banner" : "no banner"}. Return null for anything not given.`
      }`,
    });
    calls.push({ part: "visuals", schema: visualsSchema });
  }
  // Images the bookmarklet said were there but couldn't be loaded: say so instead of guessing.
  const imagesLost = wantVisuals && !shot && ((body.images?.photo && body.images.photo !== "none" && !photoImg) || (body.images?.banner && body.images.banner !== "none" && !bannerImg));

  // Get plain text whichever way it came in, for the rule checks.
  const fromPdf = body.pdfBase64 ? await pdfText(body.pdfBase64) : null;
  const plain = (fromPdf?.text || body.text || "").trim();

  // Not a profile, or the wrong tab: say so now instead of spending a model call.
  // A scanned PDF has no text layer, so the model gets to read that one itself.
  const scanned = Boolean(fromPdf) && plain.split(/\s+/).length < 40;
  if (body.focus === "full" && !body.force && !scanned) {
    const v = detectKind(plain, mode);
    if (!v.ok) return NextResponse.json({ error: v.message, kind: v.kind, ...("switchTo" in v ? { switchTo: v.switchTo } : {}) }, { status: 422 });
  }
  const li = mode === "linkedin" && plain.length > 40 ? parseLinkedIn(plain) : null;
  // The About is rated as writing, in its own pass that sees nothing else.
  if (body.focus === "full" && li?.about.trim()) calls.push({ part: "about", schema: aboutSchema });
  // Resume lines that are facts (Education, coursework, Skills, Honors), never work bullets.
  const factText = mode === "resume" && plain ? factLines(parseResume(plain)).join("\n") : "";
  const isFact = (line: string) => Boolean(factText && line.trim()) && inText(line.replace(/^[•●▪◦■\-–*·➢►]\s*/, ""), factText);
  const craft = body.focus === "full" && plain.length > 40 ? craftReport(plain, mode, fromPdf?.pages ?? null, null, fromPdf?.layout) : null;
  // Flagged lines go to the model so each fix rewrites the real line.
  const craftSummary = craft?.checks
    .map((c) =>
      c.info
        ? `- ${c.label}: not measured (no fix needed)`
        : c.status === "good"
        ? `- ${c.label}: ${c.value} (good)`
        : `- ${c.label}: ${c.value} (${c.status}). Problem: ${c.tip}${c.examples?.length ? ` Flagged: ${c.examples.map((e) => `"${e}"`).join(" | ")}` : ""}`
    )
    .join("\n");

  // A PDF with a text layer is graded from its text, like a paste. Sent as a file, the model
  // also reads it as page images, and invisible differences (a highlight, export metadata)
  // moved the same words' grade by up to 6 points. Layout still counts: the rule checks
  // measure it and their results go in the prompt. Only a scanned PDF goes to the model whole.
  const modelText = fromPdf && !scanned ? plain : body.text;
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (body.pdfBase64 && !modelText) parts.push({ inlineData: { mimeType: "application/pdf", data: body.pdfBase64 } });
  // Tells the model how many lines need rewriting, so it doesn't stop at 3.
  const weakLines = plain.length > 40 ? (craft ?? craftReport(plain, mode, null)).weakBullets : undefined;
  // The benchmark pass gets its own prompt with the peer facts. LinkedIn grading sees only his
  // career stage (from his dates): it's graded against his cohort, and more years need more proof.
  const peer = plain ? peerProfile(plain) : null;
  const pdfPart = parts.slice();
  const aim = [targetBlock(body.target, body.industry, body.job, body.niche), nicheBlock(body.industry, body.job, body.niche)].filter(Boolean).join("\n\n");
  parts.push({ text: [modelText ? recencyFact(modelText) : "", mode === "linkedin" && plain ? `STAGE (read off his dates by the server; grade him against this cohort): ${readStage(plain).label}.` : "", buildUserPrompt(aim, modelText, craftSummary, weakLines || undefined, mode, li?.featured || undefined)].filter(Boolean).join("\n\n") });
  const benchParts = [...pdfPart, { text: buildBenchmarkPrompt(aim, modelText, peer ? peerBlock(peer) : "Nothing could be read; all not listed.", location && market ? `${location}, ${market.label} for this job${market.why ? ` (${market.why})` : ""}` : location ? `${location} (no market data for this city)` : undefined, cohort ? factsBlock(cohort) : undefined) }];
  // The fit pass sees only the target and the profile.
  // LinkedIn: without the About. Fit is his jobs, and the same career read as another function when
  // only the About's wording changed (fit 50 vs 75; 2026-12-22). A profile with no real Experience keeps it.
  const aboutLines = new Set(li && li.experience.length > 200 ? li.about.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => l.length > 20) : []);
  const fitText = !aboutLines.size ? modelText : modelText?.split("\n").filter((l) => l.trim() && !aboutLines.has(l.replace(/\s+/g, " ").trim())).join("\n");
  const fitParts = [...pdfPart, { text: buildFitPrompt(aim, fitText) }];
  // Only the plan pass writes search terms, so only it sees the O*NET list.
  const planParts = onet ? [...parts, { text: onet.prompt }] : parts;

  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
  // GEMINI_ONLY (testing): grade with GEMINI_MODEL alone, no fallbacks, to measure one model.
  const models = (process.env.GEMINI_ONLY && process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : [process.env.GEMINI_MODEL, ...FALLBACK_MODELS]).filter(Boolean) as string[];

  // Every scored part, photo and banner included, is answered by the lead model only, at
  // temperature 0: another model scored the same profiles 5-19 points apart (2026-12-17 test).
  const STEADY = new Set<Part>(["scores", "benchmark", "fit", "proof", "visuals", "about"]);
  const configFor = (part: Part, schema: z.ZodType, model: string) => ({
    systemInstruction: buildSystemPrompt(mode, body.focus, part),
    responseMimeType: "application/json",
    responseJsonSchema: jsonSchemaFor(schema),
    // Scores, fit and the peer benchmark stay steady run to run (temperature 0, fixed seed);
    // the writing passes vary.
    temperature: STEADY.has(part) ? 0 : 0.8,
    ...(STEADY.has(part) ? { seed: 7 } : {}),
    // Writing passes skip most thinking: on 3.1 Flash-Lite it was ~1,700 thought tokens (~8s)
    // for no better rewrites. Scored passes keep a little, except on the backup: with any
    // thinking it loops on long profiles (9,400+ thought tokens, no answer; 2026-12-22).
    thinkingConfig: { thinkingLevel: STEADY.has(part) && model !== BACKUP_MODEL ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL },
  });

  // Filled once the plan pass names the keywords (see withSkillProof).
  let proofParts: { text: string }[] = [];

  // Which model wrote each part, returned for diagnosis (scores can differ by model).
  const answeredBy: Partial<Record<Part, string>> = {};
  const started = Date.now();
  const left = () => BUDGET_MS - (Date.now() - started);

  // One call to one model for one half. Throws unless the answer fits the schema.
  async function callModel(model: string, part: Part, schema: z.ZodType, signal: AbortSignal, beat?: () => void) {
    const t0 = Date.now();
    const input = part === "proof" ? proofParts : part === "about" ? [{ text: buildAboutPrompt(li?.about ?? "") }] : part === "benchmark" ? benchParts : part === "visuals" ? visualParts : part === "plan" ? planParts : part === "fit" ? fitParts : parts;
    const ask = {
      model,
      contents: [{ role: "user", parts: input }],
      config: { ...configFor(part, schema, model), abortSignal: signal },
    };
    // Streamed only when someone watches for a stall.
    const read = async () => {
      if (onGateway(model)) {
        const c = configFor(part, schema, model);
        const r = await askGateway({ model, system: c.systemInstruction, parts: input, schema: c.responseJsonSchema, temperature: c.temperature, signal, token: gatewayToken ?? "" });
        console.log(`${part}: vercel credit $${r.cost.toFixed(4)}`);
        return r;
      }
      if (!beat) return ai.models.generateContent(ask);
      let text = "";
      let usageMetadata: GenerateContentResponseUsageMetadata | undefined;
      for await (const c of await ai.models.generateContentStream(ask)) {
        beat();
        text += c.text ?? "";
        usageMetadata = c.usageMetadata ?? usageMetadata;
      }
      return { text, usageMetadata };
    };
    const res = await read().catch((e) => {
      if (isDaily(e)) outUntil.set(model, Date.parse(nextReset()));
      throw e;
    });
    console.log(`${part}: ${model} ${((Date.now() - t0) / 1000).toFixed(1)}s, ${res.usageMetadata?.candidatesTokenCount ?? 0} tokens out, ${res.usageMetadata?.thoughtsTokenCount ?? 0} thinking`);
    const out = schema.parse(JSON.parse(res.text ?? "")) as Record<string, unknown>;
    answeredBy[part] = model;
    return out;
  }

  // One part. Start on one fast model and add the other only if the first is slow (HEDGE_MS)
  // or fails, so a normal grade sends one request per part, not two. Rate-limit errors back
  // off and retry until the time budget runs low; then the slow model gets a turn.
  const [fastA, fastB, ...slow] = [...new Set(models)];
  const racers = [fastA, fastB].filter(Boolean);
  // One model scores a whole grade: the lead, or the backup when the lead's day is gone.
  const canBackUp = !process.env.GEMINI_ONLY && racers[0] !== BACKUP_MODEL;
  // On Vercel every request carries the project's own login; without one (local) there's no gateway.
  const gatewayToken = req.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN;
  const gatewayModel = parts.some((p) => "inlineData" in p) ? GATEWAY_FILES : GATEWAY_MODEL;
  const scorers = canBackUp ? [racers[0], BACKUP_MODEL, ...(gatewayToken ? [gatewayModel] : [])] : [racers[0]];
  const nextScorer = () => scorers.find((m) => !isOut(m));
  let scorer = nextScorer() ?? racers[0];

  function hedged(part: Part, schema: z.ZodType, first: number) {
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      // Scores: the speed backup asks the same model again (same seed, same answer), since
      // another model scores differently. The other model only steps in after a failure (next round).
      // Steady parts always lead with the same model: a different model scores 5-10 points apart,
      // and the same profile must get the same grade.
      // Writing parts skip a model that is out for the day; with one left, the second ask goes to it too.
      const live = racers.filter((m) => !isOut(m));
      const pool = live.length ? live : scorers.includes(gatewayModel) && !isOut(gatewayModel) ? [GATEWAY_WRITER] : racers;
      const lead = part === "visuals" && scorer === gatewayModel ? GATEWAY_WRITER : STEADY.has(part) ? scorer : pool[first % pool.length];
      // The gateway allows 5 asks a minute, so no speed backup there.
      const order = onGateway(lead) ? [lead] : STEADY.has(part) || pool.length === 1 ? [lead, lead] : [lead, ...pool.filter((_, k) => k !== first % pool.length)];
      if (order.includes(BACKUP_MODEL)) while (order.length < MAX_ASKS) order.push(BACKUP_MODEL);
      const ctrls: AbortController[] = [];
      const errs: unknown[] = [];
      let done = false;
      const launch = () => {
        const m = order[ctrls.length];
        if (!m) return;
        const c = new AbortController();
        ctrls.push(c);
        let last = Date.now();
        const watched = m === BACKUP_MODEL;
        // Writing parts also stop waiting on a model another part just found out of quota.
        const watch = watched || !STEADY.has(part)
          ? setInterval(() => {
              if (!done && !(watched ? Date.now() - last >= STALL_MS : isOut(m))) return;
              clearInterval(watch);
              if (done || c !== ctrls[ctrls.length - 1]) return;
              console.warn(`${part}: ${m} ${watched ? `silent for ${STALL_MS / 1000}s` : "is out"}, asking again`);
              launch();
            }, 500)
          : undefined;
        callModel(m, part, schema, AbortSignal.any([c.signal, req.signal, AbortSignal.timeout(Math.max(1_000, Math.min(LONG.has(part) ? LONG_CALL_MS : PER_CALL_MS, left())))]), watched ? () => (last = Date.now()) : undefined)
          .finally(() => clearInterval(watch))
          .then((r) => {
            if (done) return;
            done = true;
            clearTimeout(hedge);
            ctrls.forEach((x) => x !== c && x.abort());
            resolve(r);
          })
          .catch((e) => {
            if (done) return;
            errs.push(e);
            // Same model, same empty quota: asking twice only wastes time.
            if (ctrls.length < order.length && !(order[ctrls.length] === m && (isDaily(e) || retryIn(e) !== null))) {
              clearTimeout(hedge);
              launch();
            } else if (errs.length === ctrls.length) {
              done = true;
              reject(new AggregateError(errs));
            }
          });
      };
      launch();
      // Read only inside the callbacks above, which run after this line.
      const hedge = setTimeout(() => !done && launch(), SHORT.has(part) ? HEDGE_SHORT_MS : HEDGE_MS);
    });
  }

  let sawBusy = false;
  async function generate(part: Part, schema: z.ZodType) {
    let lastErr: unknown;
    // Scored parts never switch models: they keep asking the lead model while time allows.
    const rounds = 8;
    for (let round = 0; left() > 9_000 && round < rounds && !req.signal.aborted; round++) {
      try {
        return await hedged(part, schema, round);
      } catch (e) {
        lastErr = e;
        const errs = e instanceof AggregateError ? e.errors : [e];
        console.warn(`${part}: fast models failed (round ${round + 1}):`, errs.map(describe).join(" | ").slice(0, 300));
        if (STEADY.has(part) && isDaily(e)) throw e;
        // Busy, not broken: wait a moment before asking again.
        if (errs.some(isBusy)) sawBusy = true;
        const told = errs.map(retryIn).filter((x) => x !== null);
        // The gateway's minute is full and there's no time to wait it out: say so now.
        if (told.length && onGateway(scorer) && Math.min(...told) > left() - 9_000) throw e;
        const wait = told.length ? Math.min(...told) + 300 : 1_000 * (round + 1);
        if (errs.some(isBusy)) await new Promise((r) => setTimeout(r, Math.min(wait, Math.max(0, left() - 9_000))));
      }
    }
    for (const model of STEADY.has(part) ? [] : slow) {
      if (left() < 5_000 || req.signal.aborted) break;
      try {
        return await callModel(model, part, schema, AbortSignal.any([req.signal, AbortSignal.timeout(Math.min(PER_CALL_MS, left()))]));
      } catch (e) {
        lastErr = e;
        console.warn(`${part}: ${model} failed:`, describe(e));
      }
    }
    throw lastErr ?? new Error(`${part} failed`);
  }

  // Merge the halves, then cap list lengths and check facts.
  function finish(raw: Record<string, unknown>) {
    // Photo and banner ratings, plus what the bookmarklet already knew ("none" = there isn't one).
    const rated = (raw.visuals as Visuals | undefined) ?? { photo: null, banner: null };
    delete raw.visuals;
    const absent = (what: string) => ({ present: false, score: 0, verdict: "", fix: what });
    const visuals: Visuals | null = wantVisuals
      ? {
          photo: sent.photo === "none" && !shot ? absent("Add a headshot. A profile without a photo looks unfinished to recruiters.") : rated.photo ?? null,
          banner: sent.banner === "none" && !shot ? absent("Replace LinkedIn's default banner with one tied to your target field.") : rated.banner ?? null,
        }
      : null;
    const parsed = { ...raw, mode } as TargetGrade | Grade;
    const about = (raw.about as About | undefined) ?? null;
    // The About never gets resume advice: an edit to it can't bring in a number he didn't put there.
    const win = /\$\s?\d|\d[\d,.]*\s?(%|\+|x\b|[kmb]\b)/i;
    const numbersInAbout = (before: string, after: string) => Boolean(li?.about && before && inText(before, li.about)) && (win.test(after) || [...after.matchAll(/\d[\d,.]*|\[[^\]]*\]/g)].some((m) => !li?.about.includes(m[0].replace(/[.,]$/, ""))));
    // "Start About with: Closed $4.2M" is resume advice too: give the About's own weakest fix instead.
    // Same in words: "lead straight into the metrics". Telling him to cut them is fine.
    const brag = /\b(lead|open|start|begin|add|include|insert|mention|state|show|put|highlight|feature|list|focus|use|quantify|back)\b[^.;]*\b(metrics?|numbers?|stats|kpis?|quota|revenue|percentages?|wins|achievements?|accomplishments?|results)\b/i;
    const aboutTip = (fix: string) => {
      if (!about || !/\babout\b/i.test(fix) || !(win.test(fix) || brag.test(fix))) return fix;
      return ABOUT_TRAITS.map((t) => about[t.key]).filter((x) => x.fix).sort((x, y) => x.score - y.score)[0]?.fix ?? "";
    };
    if (about && "overall" in parsed) {
      const own = (parsed as { pillarFixes?: Record<string, string> }).pillarFixes;
      for (const p of PILLARS[mode]) {
        const g = pillarOf(parsed, p.key);
        g.fix = aboutTip(g.fix ?? "");
        if (own?.[p.key]) own[p.key] = aboutTip(own[p.key]);
      }
      parsed.sections.forEach((x) => (x.fix = aboutTip(x.fix)));
      parsed.startHere = parsed.startHere.filter((x) => aboutTip(`${x.change} ${x.after}`) === `${x.change} ${x.after}`);
    }
    parsed.roadmap = parsed.roadmap.filter((x) => aboutTip(x.action) === x.action);
    const stock = about && li ? aiPhrases(li.about, raw.aiPhrases as string[] | undefined) : [];
    delete (parsed as { aiPhrases?: unknown }).aiPhrases;
    if (about) {
      (parsed as { aiPhrases?: string[] }).aiPhrases = stock;
      for (const t of ABOUT_TRAITS) {
        const x = about[t.key];
        x.fix = x.score >= KEEP_ABOUT ? "" : x.fix.trim();
      }
    }
    // Only lines below the bar, and only rewrites that clearly beat them.
    parsed.rewrites = parsed.rewrites
      .filter((r) => r.beforeScore < KEEP_AT && r.afterScore >= r.beforeScore + MIN_GAIN)
      // Education, coursework and Skills lines are facts: never rewritten as action bullets.
      .filter((r) => !isFact(r.before))
      // LinkedIn: only text he wrote on his profile. Posts stay as they are.
      .filter((r) => !li || (inText(r.before, li.own) && !numbersInAbout(r.before, r.after)))
      // No made-up endorsements, approvals, pilots or sales.
      .filter((r) => !inventsClaim(r.after, entryOf(r.before, plain)) && sameWork(r.before, r.after))
      .slice(0, 8);
    if ("aboutOpening" in parsed && parsed.aboutOpening) {
      const a = parsed.aboutOpening;
      if (a.current && (a.currentScore >= KEEP_AT || a.afterScore < a.currentScore + MIN_GAIN)) {
        a.keep = a.currentScore >= KEEP_AT;
        a.after = "";
      }
      if (numbersInAbout(a.current, a.after)) a.after = "";
      // The opening is written by another pass: it can't be fine when the About reads like a resume.
      if (about && a.keep && about.humanity.score < ABOUT_STIFF) {
        a.keep = false;
        a.problem = "Reads like a resume.";
      }
    }
    // Never "pin X to Featured" when X is already pinned.
    const pinned = (t: string) => {
      if (!li?.featured || !/\b(pin|featured?)\b/i.test(t)) return false;
      const what = t.replace(/\b(pin|pinned|add|to|the|your|a|an|in|on|featured?|section|project|post|link|this|weekend)\b/gi, " ");
      return what.split(/\W+/).filter((w) => w.length >= 4).some((w) => inText(w, li.featured));
    };
    // Under ~3 years of work almost no one has a recommendation: don't send him to get one.
    const early = (yearsOut(plain) ?? 99) < 3;
    const recAsk = (t: string) => early && /\brecommendation/i.test(t);
    parsed.roadmap = parsed.roadmap.filter((r) => !pinned(r.action) && !recAsk(r.action)).slice(0, 5);
    if ("startHere" in parsed) parsed.startHere = parsed.startHere.filter((x) => !recAsk(JSON.stringify(x)));
    if (parsed.stretch?.action && recAsk(parsed.stretch.action)) parsed.stretch = { ...parsed.stretch, action: "", how: "" };
    if (parsed.stretch?.action && pinned(parsed.stretch.action)) parsed.stretch = { ...parsed.stretch, action: "", how: "" };
    parsed.targetFit.gaps = parsed.targetFit.gaps.slice(0, 5);
    // One fit number everywhere: the steady fit pass, not the writing pass's guess.
    if (parsed.fit) {
      parsed.fit.score = steadyFit(parsed.fit.score, parsed.fit.sameFunction);
      parsed.targetFit.score = parsed.fit.score;
    }
    if ("overall" in parsed) {
      // Facts sections are rewritten, never cut: deleting a school's description leaves a hole.
      const facts = li ? li.education : factText;
      parsed.cut = parsed.cut.filter((c) => !(facts && inText(c.text, facts)) && !isPageChrome(c.text) && (!li || inText(c.text, li.own))).slice(0, 6);
      // Posts are graded only on whether he posts (a check), never on what they say.
      parsed.sections = parsed.sections
        .filter((x) => !(li && /activity|post/i.test(x.name)))
        // Scored after the overall (sectionScores): nothing to change means no points to gain.
        .map((x) => (/^\s*(keep( it| as is)?|no changes?( needed)?|nothing to change)\.?\s*$/i.test(x.fix) ? { ...x, gain: 0, fix: "No changes needed." } : x))
        .slice(0, 6);
      // Evidence must be his real words. Drop anything the model paraphrased or invented.
      if (plain)
        PILLARS[mode].forEach((p) => {
          const g = pillarOf(parsed, p.key);
          g.evidence = g.evidence.filter((q) => inText(q, plain)).slice(0, 2);
        });
      parsed.craft = craft ? (visuals || about ? craftReport(plain, mode, null, null, null, visuals, about) : structuredClone(craft)) : null;
      parsed.startHere = parsed.startHere
        .slice(0, 3)
        .map((s) => {
          const before = s.before && inText(s.before, plain) ? s.before : "";
          // Rewrites of his own lines can't add numbers or tools he never gave.
          return { ...s, before, after: honestSkills(before ? bracketGuesses(s.after, entryOf(before, plain)) : s.after, plain, before), post: Boolean(li && before && !inText(before, li.own)) };
        })
        // A to-do list isn't an edit ("Add a roadmap: 1. ... 2. ..."): that belongs in Do next.
        .filter((s) => s.after.trim() && !s.post && !numbersInAbout(s.before, s.after) && !inventsClaim(s.after, entryOf(s.before, plain)) && !/\b1\.\s[^]*\b2\.\s/.test(s.after) && !/\broadmap\b/i.test(s.change))
        .map((s) => {
          delete (s as { post?: boolean }).post;
          return s;
        });
      // A weak About stays a step even when the model's own edit was dropped for bringing wins in.
      const opening = "aboutOpening" in parsed ? parsed.aboutOpening : null;
      if (about && opening?.after && aboutScore(about) < 50 && !parsed.startHere.some((x) => Boolean(x.before && li && inText(x.before, li.about)))) {
        const weakest = ABOUT_TRAITS.map((t) => about[t.key]).filter((x) => x.fix).sort((x, y) => x.score - y.score)[0];
        if (weakest) parsed.startHere = [{ change: weakest.fix, before: opening.current, after: opening.after, lifts: "Story" }, ...parsed.startHere].slice(0, 3);
      }
    }
    if (mode === "linkedin" && "headline" in parsed && parsed.headline && parsed.keywords) {
      const h = parsed.headline;
      // Good enough is good enough: a headline that clears the bar is kept, and an option
      // only shows if it clearly beats his (lib/pillars.ts KEEP_AT, MIN_GAIN).
      const seen = new Set<string>();
      h.options = h.options
        .map((o) => ({ ...o, text: o.text.trim() }))
        .filter((o) => o.text && !seen.has(o.text) && seen.add(o.text) && (!h.current || o.score >= h.currentScore + MIN_GAIN))
        .slice(0, 3);
      const headlineCheck = "craft" in parsed ? parsed.craft?.checks.find((x) => x.label === "Headline") : undefined;
      if (h.current && h.currentScore >= KEEP_AT && headlineCheck?.status !== "bad") {
        h.keep = true;
        h.options = [];
      }
      parsed.keywords = parsed.keywords.filter(isSkill).slice(0, 12);
      // The model's copy of his headline only counts if it's really in the text.
      const quoted = plain && h.current && inText(h.current, plain) ? h.current : null;
      if (li) {
        const headline = li.headline ?? quoted;
        parsed.keywordMap = withProof(keywordCoverage(parsed.keywords, li, headline), parsed, linkedinPlaces(li, headline)).map((k) => (onet?.has(k.term) ? { ...k, onet: true } : k));
        // The parser missed the headline: rerun the headline check on the model's verified copy.
        if ("overall" in parsed && parsed.craft && !li.headline && quoted) parsed.craft = craftReport(plain, mode, null, quoted, null, visuals, about);
      } else parsed.keywordMap = [];
    }
    // Resume: the same skills table, found in work bullets or the Skills section.
    if (mode === "resume" && "keywords" in parsed && Array.isArray(parsed.keywords)) {
      parsed.keywords = parsed.keywords.filter(isSkill).slice(0, 12);
      const r = parsed as { keywordMap?: KeywordHit[]; keywords: string[] };
      r.keywordMap = plain ? withProof(resumeKeywordCoverage(r.keywords, plain), parsed, resumePlaces(plain)).map((k) => (onet?.has(k.term) ? { ...k, onet: true } : k)) : [];
    }
    // The model can overrule a rule that misjudged his text (a URL he chose read as random),
    // but only on judgment checks and only by quoting his real words. The check then counts
    // as passed, and nothing tells him to fix it.
    if ("overall" in parsed && parsed.craft) {
      const overruled = new Set<string>();
      for (const d of parsed.disputes ?? []) {
        const c = parsed.craft.checks.find((x) => x.label.toLowerCase() === d.check.trim().toLowerCase());
        if (!c || c.status === "good" || c.info || !(DISPUTABLE as readonly string[]).includes(c.label)) continue;
        if (!d.quote.trim() || !inText(d.quote, plain)) continue;
        parsed.craft.score = Math.min(100, Math.round(parsed.craft.score + ((c.gain ?? 0) * 100) / checksWeight(mode)));
        Object.assign(c, { status: "good", gain: 0, tip: `Rule flagged it; review says fine. ${d.reason}`.trim(), examples: undefined });
        overruled.add(c.label.toLowerCase());
      }
      if (overruled.size) parsed.startHere = parsed.startHere.filter((s) => !overruled.has(s.lifts.trim().toLowerCase()));
    }
    if ("disputes" in parsed) delete (parsed as { disputes?: unknown }).disputes;
    // Hang each fix on its check. A "before" only counts if it's really his line.
    if ("overall" in parsed && parsed.craft) {
      for (const f of parsed.fixes ?? []) {
        // The model sometimes copies the whole rule line ("Weak phrases: ... (ok). Problem: ...").
        const name = f.check.trim().toLowerCase();
        const c = parsed.craft.checks.find((x) => name === x.label.toLowerCase() || name.startsWith(x.label.toLowerCase() + ":"));
        if (!c || c.status === "good" || c.info || c.fix || c.sameAs || !f.after.trim() || inventsClaim(f.after, entryOf(f.before, plain)) || numbersInAbout(f.before, f.after)) continue;
        const before = f.before && inText(f.before, plain) ? f.before : "";
        // One change often fixes several checks (a new About opening). Show it once.
        const first = parsed.craft.checks.find((x) => x.fix && x.fix.after.trim() === f.after.trim());
        if (first) c.sameAs = first.label;
        else if (mode === "resume" && isFact(before)) continue;
        else c.fix = { before, after: honestSkills(before ? bracketGuesses(f.after, entryOf(before, plain)) : f.after, plain, before) };
      }
      // A red headline check always gets the first headline option.
      const hc = parsed.craft.checks.find((x) => x.label === "Headline");
      if (hc && hc.status !== "good" && !hc.fix && "headline" in parsed && parsed.headline?.options?.[0] && !inventsClaim(parsed.headline.options[0].text, plain))
        hc.fix = { before: parsed.headline.current && inText(parsed.headline.current, plain) ? parsed.headline.current : "", after: parsed.headline.options[0].text };
    }
    parsed.rewrites = parsed.rewrites.map((r) => ({ ...r, after: bracketGuesses(r.after, entryOf(r.before, plain)) }));
    if ("headline" in parsed && parsed.headline)
      parsed.headline.options = parsed.headline.options.filter((o) => !inventsClaim(o.text, plain)).map((o) => ({ ...o, text: bracketGuesses(o.text, plain) }));
    if ("aboutOpening" in parsed && parsed.aboutOpening)
      parsed.aboutOpening.after = inventsClaim(parsed.aboutOpening.after, plain) ? "" : bracketGuesses(parsed.aboutOpening.after, plain);
    // Full grades and re-aims both carry a benchmark.
    if ("benchmark" in parsed && parsed.benchmark) {
      // The model keeps listing things he already has. Drop any item his own text proves.
      parsed.benchmark.has = parsed.benchmark.has.filter((h) => !alreadyHas(h, plain)).slice(0, 3);
      // The stage comes from his dates, not the model.
      const b = parsed.benchmark;
      for (const k of ["stage", "major", "school", "experience", "missing", "location", "marketWhy", "source"] as const) delete b[k];
      if (peer) {
        b.stage = peer.stage.label;
        if (peer.major) b.major = peer.major;
        if (peer.school) b.school = peer.school;
        if (peer.experience) b.experience = peer.experience;
        if (peer.missing.length) b.missing = peer.missing;
      }
      if (location) b.location = location;
      // The peer is a top applicant in this city; no fixed points for the place.
      if (market) b.marketWhy = `${market.label} market for this job; the peer is a top applicant there`;
      if (cohort) b.source = citation(cohort, stageKey(peer?.stage.label));
      // The field moves the bar by a fixed amount: consulting sits above Big 4 (hires had more
      // internships). The city doesn't: the model scores the peer among applicants there.
      b.score = Math.max(0, Math.min(98, Math.round(b.score + (cohort ? fieldShift(cohort) : 0))));
    }
    // No photo or banner to look at: say how to get them graded.
    if ("overall" in parsed && parsed.craft && wantVisuals && !visuals?.photo && !visuals?.banner)
      parsed.craft.checks.push({
        label: "Photo & banner",
        value: imagesLost ? "Couldn't load" : "Not rated",
        status: "ok",
        info: true,
        tip: imagesLost
          ? "LinkedIn wouldn't hand over the images. Add a screenshot of the top of your profile to grade them."
          : "Use the Grade my LinkedIn button, or add a screenshot of the top of your profile, to grade them.",
      });
    // Blend each pillar with its rule-measured half (lib/measures.ts), so the AI's drift on
    // near-identical profiles moves the score less. The AI's own number is kept for display.
    if ("overall" in parsed && plain) {
      const mp = measuredPillars(plain, mode, parsed.craft?.score ?? null);
      const measured = mp?.pillars;
      const share = mp?.share ?? 0;
      if (measured) {
        parsed.measured = {};
        for (const p of PILLARS[mode]) {
          const m = measured[p.key];
          if (!m) continue;
          const g = pillarOf(parsed, p.key);
          parsed.measured[p.key] = { ...m, ai: g.score };
          g.score = Math.round(g.score * (1 - share) + m.score * share);
        }
      }
    }
    // LinkedIn: how the About reads is a fixed share of Story.
    if ("overall" in parsed && about) {
      const s = pillarOf(parsed, "story");
      s.score = Math.round(s.score * (1 - ABOUT_SHARE) + aboutScore(about) * ABOUT_SHARE);
    }
    // LinkedIn: search-term coverage is a fixed share of Findability.
    if (mode === "linkedin" && "overall" in parsed && "keywordMap" in parsed && parsed.keywordMap?.length) {
      const f = pillarOf(parsed, "findability");
      const cov = (100 * parsed.keywordMap.filter((k) => k.in.length).length) / parsed.keywordMap.length;
      f.score = Math.round(f.score * (1 - SKILLS_SHARE) + cov * SKILLS_SHARE);
    }
    if ("overall" in parsed) {
      // "Keep it" and a middling score don't go together: a pillar with nothing to change is 90+.
      PILLARS[mode].forEach((p) => {
        const g = pillarOf(parsed, p.key);
        // Only a bare "Keep." counts; "Keep X, but add Y" is a real fix.
        if (/^\s*(keep( it| as is)?|no changes?( needed)?|nothing to change)\.?\s*$/i.test(g.fix ?? "")) {
          if (g.score >= KEEP_FROM) g.score = Math.max(g.score, KEEP_FLOOR);
          g.fix = "";
        }
      });
      // Under 90 always comes with a change: borrow the Start here step or section fix aimed at it.
      PILLARS[mode].forEach((p) => {
        const g = pillarOf(parsed, p.key);
        if (g.score >= 90 || g.fix?.trim()) return;
        const own = (parsed as { pillarFixes?: Record<string, string> }).pillarFixes?.[p.key]?.trim();
        if (own && !/^keep\b/i.test(own)) {
          g.fix = own;
          return;
        }
        console.warn(`[grade] borrowed fix for ${p.key} (${g.score})`);
        const step = parsed.startHere.find((s) => s.lifts?.toLowerCase().includes(p.name.toLowerCase()));
        const sec = parsed.sections.find(
          (s) => (s.gain ?? 0) > 0 && s.fix && !/^no changes/i.test(s.fix) && SECTION_PILLARS[mode].find(([re]) => re.test(s.name))?.[1].includes(p.key)
        );
        const rw = parsed.rewrites.find((r) => g.evidence?.some((e) => inText(e, r.before))) ?? parsed.rewrites[0];
        g.fix = step ? step.change : sec ? sec.fix : rw ? `Rewrite "${rw.before.replace(/^\s*[-•]\s*/, "")}" as "${rw.after.replace(/^\s*[-•]\s*/, "")}"` : "";
      });
      delete (parsed as { pillarFixes?: unknown }).pillarFixes;
      // Roles with a title and no description prove nothing: the model kept rating them 95.
      const er = plain ? emptyRoles(plain) : null;
      if (er && (er.currentEmpty || er.empty * 2 > er.roles)) {
        const p = pillarOf(parsed, mode === "linkedin" ? "proof" : "signal");
        if (p.score > EMPTY_ROLES_CAP) p.score = EMPTY_ROLES_CAP;
      }
      // The model's yes/no answers, turned into caps here so every run applies them the same way.
      // Students (0 years out) are never touched: internships are their ceiling, not a flaw.
      const flags = parsed as { knownEmployer?: boolean; ownPublicProof?: boolean; causedChange?: boolean; newToFunction?: boolean };
      const careerYears = plain ? yearsOut(plain) : null;
      const out = careerYears ?? 0;
      const rules: { noLift: boolean; newFunction: boolean; earlyCap?: number } = { noLift: false, newFunction: false };
      if (mode === "linkedin" && out >= 1) {
        const cap = (k: string, v: number) => {
          const p = pillarOf(parsed, k);
          if (p.score > v) p.score = v;
        };
        if (flags.knownEmployer === false && flags.ownPublicProof === false) {
          for (const [k, v] of Object.entries(UNPLACED_CAPS)) cap(k, v);
          rules.noLift = true;
        }
        if (flags.causedChange === false) cap("proof", NO_CHANGE_PROOF_CAP);
        // Time in the function comes from the steady fit pass (years), with the model's yes/no as a
        // fallback: the scores pass rarely called a recent career change "new to the function".
        const fnYears = (parsed.fit as { years?: number } | undefined)?.years;
        const isNew = (fnYears !== undefined && fnYears < NEW_FUNCTION_MAX_YEARS) || flags.newToFunction === true;
        if (rules.noLift && out <= EARLY_MAX_OUT && fnYears !== undefined && fnYears < EARLY_MAX_FN && pillarOf(parsed, "proof").score <= EARLY_PROOF)
          rules.earlyCap = EARLY_BASE + EARLY_PER_YEAR * fnYears;
        rules.newFunction = isNew && out >= NEW_FUNCTION_YEARS && !(flags.knownEmployer === true && pillarOf(parsed, "proof").score >= 92);
      }
      if (process.env.NODE_ENV !== "production") console.log("calib-flags", JSON.stringify({ ...flags, out, fnYears: (parsed.fit as { years?: number } | undefined)?.years, ...rules }));
      delete flags.knownEmployer;
      delete flags.ownPublicProof;
      delete flags.causedChange;
      delete flags.newToFunction;
      scoreOverall(parsed, mode, careerYears, rules, about ? ((parsed as { aiPercent?: number }).aiPercent ?? 0) : 0);
      sectionScores(parsed, mode);
      // One About rating everywhere: the section shows the About pass's score and its weakest trait's fix.
      const aboutRow = about && parsed.sections.find((x) => /^(about|summary)\b/i.test(x.name));
      if (about && aboutRow) {
        const weakest = ABOUT_TRAITS.reduce((a, b) => (about[b.key].score < about[a.key].score ? b : a));
        aboutRow.score = aboutScore(about);
        aboutRow.fix = about[weakest.key].fix || (aboutRow.score >= 90 ? "No changes needed." : "");
      }
      // An A is an A: drop wording polish (rewrites, line edits, fixes for minor checks) and
      // keep only real problems. The stretch goal still points somewhere bigger.
      if (parsed.overall.score >= A_GRADE) {
        parsed.rewrites = [];
        parsed.startHere = parsed.startHere.filter((s) => !s.before);
        parsed.craft?.checks.forEach((c) => {
          if (c.status !== "bad") delete c.fix;
        });
        PILLARS[mode].forEach((p) => {
          const g = pillarOf(parsed, p.key);
          if (g.score >= 90) g.fix = "";
        });
        if ("headline" in parsed && parsed.headline && !parsed.headline.keep && parsed.craft?.checks.find((c) => c.label === "Headline")?.status !== "bad") {
          parsed.headline.keep = true;
          parsed.headline.options = [];
        }
      }
    }
    if ("overall" in parsed) {
      parsed.overall.exact = Math.round((parsed.overall.exact ?? parsed.overall.score) * 10) / 10;
      if (parsed.overall.rawExact !== undefined) parsed.overall.rawExact = Math.round(parsed.overall.rawExact * 100) / 100;
      // Header quotes: clear examples only (lib/marks.ts), picked from the final scores.
      (parsed as { marks?: unknown }).marks = markedLines(parsed, PILLARS[mode]);
    }
    return JSON.parse(JSON.stringify(parsed).replace(/\s*—\s*/g, ", "));
  }

  // After the plan names the keywords: one steady pass asks, for every keyword his profile doesn't
  // name, whether a line shows it anyway. The plan pass alone proves only a few. Runs while the
  // scores pass is still going, so it adds little time. Extra: if it fails, the plan's own proofs stay.
  async function withSkillProof(plan: Record<string, unknown>) {
    const terms = Array.isArray(plan.keywords) ? (plan.keywords as string[]).filter(isSkill).slice(0, 12) : [];
    if (!terms.length || !plain) return plan;
    const headline = li?.headline ?? null;
    const hits = li ? keywordCoverage(terms, li, headline) : resumeKeywordCoverage(terms, plain);
    const missing = hits.filter((k) => !k.in.length).map((k) => k.term);
    if (!missing.length) return plan;
    proofParts = [{ text: buildProofPrompt(missing, plain) }];
    try {
      const { skillProof = [] } = (await generate("proof", proofSchema)) as { skillProof?: Proof[] };
      return { ...plan, skillProof: [...skillProof, ...((plan.skillProof as Proof[] | undefined) ?? [])] };
    } catch (e) {
      console.warn("proof dropped:", describe(e));
      return plan;
    }
  }

  try {
    // The benchmark is extra: if only it fails, the grade still goes out without it.
    // The About rating is not: without it the same profile graded 91 instead of 85.
    // The plan (rewrites, next steps) isn't scored, so a switch to the backup keeps it.
    let plan: Promise<Record<string, unknown>> | null = null;
    const runAll = (by = scorer) => Promise.all(
      calls.map((c) =>
        c.part === "benchmark" || c.part === "visuals"
          ? generate(c.part, c.schema).catch((e) => (console.warn(`${c.part} dropped:`, describe(e)), {}))
          : c.part === "plan"
            ? (plan ??= generate(c.part, c.schema)).then((p) => (by === scorer ? withSkillProof(p) : p))
            : generate(c.part, c.schema)
      )
    );
    // A model that runs out for the day hands the whole grade to the next one.
    const grade = async (): Promise<Record<string, unknown>[]> => {
      const by = scorer;
      return runAll().catch((e) => {
        const next = isDaily(e) ? nextScorer() : undefined;
        if (!next || next === by) throw e;
        scorer = next;
        console.warn(`${by} is out for the day: grading on ${next}`);
        return grade();
      });
    };
    const halves = await grade();
    return NextResponse.json({ ...finish(Object.assign({}, ...halves)), answeredBy, ...(scorer !== racers[0] ? { backup: true } : {}) });
  } catch (e) {
    const errs = e instanceof AggregateError ? e.errors : [e];
    console.error("grade failed:", errs.map(describe).join(" | "));
    // Only when every model is out: one slow model isn't "out of free grades".
    if (errs.every(isDaily)) return NextResponse.json({ error: "Out of free grades today.", kind: "daily", resetAt: nextReset() }, { status: 429 });
    if (errs.some((x) => /Abort|Timeout/i.test(String((x as Error)?.name)))) return NextResponse.json({ error: "Took too long. Try again." }, { status: 504 });
    if (sawBusy || errs.some(isBusy))
      return NextResponse.json({ error: "Lots of grading happening right now. Give it a minute and try again." }, { status: 503 });
    return NextResponse.json({ error: "Failed. Try again, or paste text." }, { status: 502 });
  }
}
