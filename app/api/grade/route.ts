import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { NextResponse } from "next/server";
import { detectKind } from "@/lib/detect";
import { partsFor, pillarOf, requestSchema, type Grade, type Mode, type Part, type TargetGrade } from "@/lib/schema";
import { buildSystemPrompt, buildUserPrompt } from "@/lib/prompts";
import { craftReport, inText, isBenProfile } from "@/lib/checks";
import { CHECKS_WEIGHT, PILLARS } from "@/lib/pillars";
import { keywordCoverage, parseLinkedIn } from "@/lib/linkedin";
import { measureLayout, type Layout } from "@/lib/layout";

export const runtime = "nodejs";
export const maxDuration = 60;

// Gemini rejects the "$schema" meta key, so drop it.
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
const BUDGET_MS = 55_000;


function letter(score: number) {
  const bands: [number, string][] = [
    [95, "A+"], [85, "A"], [80, "A-"], [75, "B+"], [68, "B"], [62, "B-"], [56, "C+"], [50, "C"], [45, "C-"], [35, "D"],
  ];
  return bands.find(([min]) => score >= min)?.[1] ?? "F";
}

// Overall = model judgment on five pillars, anchored by rule checks the model can't move.
// Weights live in lib/pillars.ts.
function scoreOverall(g: Grade, mode: Mode) {
  const pillars = PILLARS[mode];
  let total = pillars.reduce((s, p) => s + pillarOf(g, p.key).score * (p.weight / 100), 0);
  // No text to run checks on (scanned PDF): that weight goes to the last pillar
  // (Presentation for a resume, Story for LinkedIn).
  const fallback = pillarOf(g, pillars[pillars.length - 1].key).score;
  total += (g.craft ? g.craft.score : fallback) * (CHECKS_WEIGHT / 100);
  g.overall.score = Math.round(total);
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

// Ben's facts are in the prompt for the benchmark joke. Anywhere else, in someone else's
// report, they're a leak: drop the sentence that carries one.
const BEN_TERMS = /\b(babson|flexoptix|nothing ai|home depot|analyst initiative|lse|london school of economics|summa cum laude)\b/i;
function scrubBen(s: string, plain: string) {
  const m = s.match(BEN_TERMS);
  if (!m || plain.toLowerCase().includes(m[0].toLowerCase())) return s;
  return s
    .split(/(?<=[.!?])\s+/)
    .filter((x) => !BEN_TERMS.test(x))
    .join(" ")
    .trim();
}
function scrubAll<T>(v: T, plain: string): T {
  if (typeof v === "string") return scrubBen(v, plain) as T;
  if (Array.isArray(v)) return v.map((x) => scrubAll(x, plain)).filter((x) => x !== "") as T;
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "benchmark" ? x : scrubAll(x, plain)])) as T;
  return v;
}

// Only Ben Singer's own profile scores perfect. The server decides, never the model.
function perfect(g: TargetGrade | Grade, mode: Mode) {
  g.targetFit.score = 100;
  if ("overall" in g) {
    g.overall.score = 100;
    g.overall.grade = "A+";
    PILLARS[mode].forEach((p) => (pillarOf(g, p.key).score = 100));
    g.sections.forEach((s) => (s.score = 100));
    if (g.craft) {
      g.craft.score = 100;
      g.craft.checks.forEach((c) => {
        c.status = "good";
        c.examples = [];
        c.gain = 0;
        delete c.fix;
      });
    }
  }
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
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : "Bad request.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const mode = body.mode;
  const calls = partsFor(mode, body.focus);

  // Get plain text whichever way it came in, for the Ben gate and the rule checks.
  const fromPdf = body.pdfBase64 ? await pdfText(body.pdfBase64) : null;
  const plain = (fromPdf?.text || body.text || "").trim();
  const isBen = isBenProfile(plain, mode);

  // Not a profile, or the wrong tab: say so now instead of spending a model call.
  // A scanned PDF has no text layer, so the model gets to read that one itself.
  const scanned = Boolean(fromPdf) && plain.split(/\s+/).length < 40;
  if (body.focus === "full" && !body.force && !isBen && !scanned) {
    const v = detectKind(plain, mode);
    if (!v.ok) return NextResponse.json({ error: v.message, kind: v.kind, ...("switchTo" in v ? { switchTo: v.switchTo } : {}) }, { status: 422 });
  }
  const li = mode === "linkedin" && plain.length > 40 ? parseLinkedIn(plain) : null;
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

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (body.pdfBase64) parts.push({ inlineData: { mimeType: "application/pdf", data: body.pdfBase64 } });
  // Tells the model how many lines need rewriting, so it doesn't stop at 3.
  const weakLines = plain.length > 40 ? (craft ?? craftReport(plain, mode, null)).weakBullets : undefined;
  parts.push({ text: buildUserPrompt(body.target, body.text, isBen, craftSummary, weakLines || undefined, mode) });

  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
  const models = [process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean) as string[];

  const configFor = (part: Part, schema: z.ZodType) => ({
    systemInstruction: buildSystemPrompt(mode, body.focus, isBen, part),
    responseMimeType: "application/json",
    responseJsonSchema: jsonSchemaFor(schema),
    temperature: 0.8,
    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
  });

  const started = Date.now();
  const left = () => BUDGET_MS - (Date.now() - started);

  // One call to one model for one half. Throws unless the answer fits the schema.
  async function callModel(model: string, part: Part, schema: z.ZodType, signal: AbortSignal) {
    const res = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: { ...configFor(part, schema), abortSignal: signal },
    });
    return schema.parse(JSON.parse(res.text ?? "")) as Record<string, unknown>;
  }

  // One half: race the two fast models, race them again if both fail,
  // and only then try the slow model with whatever time is left.
  const [fastA, fastB, ...slow] = [...new Set(models)];
  const racers = [fastA, fastB].filter(Boolean);
  async function generate(part: Part, schema: z.ZodType) {
    let lastErr: unknown;
    for (let round = 0; round < 2; round++) {
      if (round > 0 && left() < 12_000) break;
      const controllers = racers.map(() => new AbortController());
      try {
        return await Promise.any(
          racers.map((m, i) =>
            callModel(m, part, schema, AbortSignal.any([controllers[i].signal, AbortSignal.timeout(Math.min(PER_CALL_MS, left()))])).then((r) => {
              controllers.forEach((c, j) => j !== i && c.abort());
              return r;
            })
          )
        );
      } catch (e) {
        lastErr = e instanceof AggregateError ? e.errors : e;
        console.warn(`${part}: fast models failed (round ${round + 1}):`, String(JSON.stringify(lastErr)).slice(0, 300));
      }
    }
    for (const model of slow) {
      if (left() < 5_000) break;
      try {
        return await callModel(model, part, schema, AbortSignal.timeout(Math.min(PER_CALL_MS, left())));
      } catch (e) {
        lastErr = e;
        console.warn(`${part}: ${model} failed:`, String((e as Error)?.message ?? e).slice(0, 200));
      }
    }
    throw lastErr ?? new Error(`${part} failed`);
  }

  // Merge the halves, then cap list lengths, check facts, and apply the Ben override.
  function finish(raw: Record<string, unknown>) {
    const parsed = { ...(isBen ? raw : scrubAll(raw, plain)), isBen, mode } as TargetGrade | Grade;
    parsed.rewrites = parsed.rewrites.slice(0, 8);
    parsed.roadmap = parsed.roadmap.slice(0, 5);
    parsed.targetFit.gaps = parsed.targetFit.gaps.slice(0, 5);
    if ("overall" in parsed) {
      parsed.cut = parsed.cut.slice(0, 6);
      parsed.sections = parsed.sections.slice(0, 6);
      parsed.benchmark.has = parsed.benchmark.has.slice(0, 3);
      parsed.benchmark.ben = parsed.benchmark.ben.replace(/\s*\b(single-handedly|singlehandedly|all by himself)\b/gi, "").trim();
      // The line must name him, or nobody knows who it's about.
      if (parsed.benchmark.ben && !/\bBen\b/.test(parsed.benchmark.ben))
        parsed.benchmark.ben = `Ben ${parsed.benchmark.ben[0].toLowerCase()}${parsed.benchmark.ben.slice(1)}`;
      // Evidence must be his real words. Drop anything the model paraphrased or invented.
      if (plain)
        PILLARS[mode].forEach((p) => {
          const g = pillarOf(parsed, p.key);
          g.evidence = g.evidence.filter((q) => inText(q, plain)).slice(0, 2);
        });
      parsed.craft = craft ? structuredClone(craft) : null;
      parsed.startHere = parsed.startHere.slice(0, 3).map((s) => {
        const before = s.before && inText(s.before, plain) ? s.before : "";
        // Rewrites of his own lines can't add numbers he never gave.
        return { ...s, before, after: before ? bracketGuesses(s.after, plain) : s.after };
      });
    }
    if (mode === "linkedin" && "headline" in parsed && parsed.headline && parsed.keywords) {
      const h = parsed.headline;
      h.options = [...new Set(h.options.map((o) => o.trim()))].slice(0, 3);
      parsed.keywords = parsed.keywords.slice(0, 12);
      // The model's copy of his headline only counts if it's really in the text.
      const quoted = plain && h.current && inText(h.current, plain) ? h.current : null;
      if (li) {
        const headline = li.headline ?? quoted;
        parsed.keywordMap = keywordCoverage(parsed.keywords, li, headline);
        // The parser missed the headline: rerun the headline check on the model's verified copy.
        if ("overall" in parsed && parsed.craft && !li.headline && quoted) parsed.craft = craftReport(plain, mode, null, quoted);
      } else parsed.keywordMap = [];
    }
    // Hang each fix on its check. A "before" only counts if it's really his line.
    if ("overall" in parsed && parsed.craft) {
      for (const f of parsed.fixes ?? []) {
        // The model sometimes copies the whole rule line ("Weak phrases: ... (ok). Problem: ...").
        const name = f.check.trim().toLowerCase();
        const c = parsed.craft.checks.find((x) => name === x.label.toLowerCase() || name.startsWith(x.label.toLowerCase() + ":"));
        if (!c || c.status === "good" || c.info || c.fix || c.sameAs || !f.after.trim()) continue;
        const before = f.before && inText(f.before, plain) ? f.before : "";
        // One change often fixes several checks (a new About opening). Show it once.
        const first = parsed.craft.checks.find((x) => x.fix && x.fix.after.trim() === f.after.trim());
        if (first) c.sameAs = first.label;
        else c.fix = { before, after: before ? bracketGuesses(f.after, plain) : f.after };
      }
      // The About opening rewrite covers the top of About if the model left that check bare.
      const fc = parsed.craft.checks.find((x) => x.label === "Above the fold");
      if (fc && fc.status !== "good" && !fc.fix && !fc.sameAs && "aboutOpening" in parsed && parsed.aboutOpening?.after)
        fc.fix = { before: parsed.aboutOpening.current && inText(parsed.aboutOpening.current, plain) ? parsed.aboutOpening.current : "", after: parsed.aboutOpening.after };
      // A red headline check always gets the first headline option.
      const hc = parsed.craft.checks.find((x) => x.label === "Headline");
      if (hc && hc.status !== "good" && !hc.fix && "headline" in parsed && parsed.headline?.options?.[0])
        hc.fix = { before: parsed.headline.current && inText(parsed.headline.current, plain) ? parsed.headline.current : "", after: parsed.headline.options[0] };
    }
    parsed.rewrites = parsed.rewrites.map((r) => ({ ...r, after: bracketGuesses(r.after, plain) }));
    if ("headline" in parsed && parsed.headline) parsed.headline.options = parsed.headline.options.map((o) => bracketGuesses(o, plain));
    if ("aboutOpening" in parsed && parsed.aboutOpening) parsed.aboutOpening.after = bracketGuesses(parsed.aboutOpening.after, plain);
    if ("overall" in parsed) scoreOverall(parsed, mode);
    if (isBen) perfect(parsed, mode);
    return JSON.parse(JSON.stringify(parsed).replace(/\s*—\s*/g, ", "));
  }

  try {
    const halves = await Promise.all(calls.map((c) => generate(c.part, c.schema)));
    return NextResponse.json(finish(Object.assign({}, ...halves)));
  } catch (e) {
    console.error("grade failed", e);
    return NextResponse.json({ error: "Failed. Try again, or paste text." }, { status: 502 });
  }
}
