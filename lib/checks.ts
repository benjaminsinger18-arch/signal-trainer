// Deterministic resume checks. Same text in, same numbers out; the LLM can't move these.
// Weights borrowed from open-source ATS scorers (action verbs, quantified impact,
// weak phrases, length, sections, contact), tuned for students.
import type { Check, CraftReport, Mode } from "./schema";

const VERBS = new Set(
  `accelerated achieved acquired analyzed architected automated boosted built captured championed closed coached co-founded cofounded
  conceived converted created cut debugged decreased delivered designed developed directed doubled drafted drove earned eliminated
  engineered established exceeded executed expanded forecasted founded generated grew hired identified implemented improved increased
  initiated installed instituted interviewed launched led managed mentored modeled negotiated opened optimized orchestrated organized
  originated overhauled owned pioneered pitched produced programmed published raised ran rebuilt recruited redesigned reduced
  refactored restructured revamped saved scaled secured shipped simplified sold sourced spearheaded started streamlined structured
  taught tested tripled trained transformed valued won wrote prospected qualified booked researched presented authored audited
  coordinated planned evaluated assessed partnered collaborated facilitated deployed migrated prototyped trained underwrote
  valued priced built-out benchmarked consolidated captured`
    .split(/\s+/)
    .filter(Boolean)
);

const WEAK = /\b(responsible for|helped|assisted|assisting|participated|involved in|worked on|tasked with|duties included|exposure to|supported|in charge of|familiar with)\b/gi;
const BUZZ = /\b(hard[- ]?working|team player|detail[- ]oriented|self[- ]starter|passionate|results[- ]driven|motivated|go[- ]getter|synergy|dynamic|think outside the box|excellent communication|fast learner|people person|proactive)\b/gi;
const BULLET = /^\s*[•●▪◦■\-–*·➢►]\s*/;
const YEAR = /\b(19|20)\d{2}\b/g;
const NUMBER = /(\d|%|\$|£|€|\b(two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand|million|billion)\b)/i;

function bulletLines(text: string) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const marked = lines.filter((l) => BULLET.test(l)).map((l) => l.replace(BULLET, ""));
  if (marked.length >= 3) return marked;
  // No bullet glyphs (common in PDF extraction): take sentence-like lines.
  return lines.filter((l) => {
    const w = l.split(/\s+/).length;
    return w >= 6 && w <= 45 && /^[A-Za-z]/.test(l) && !/@|\|/.test(l);
  });
}

function firstWord(l: string) {
  return (l.match(/^[A-Za-z-]+/)?.[0] ?? "").toLowerCase();
}

// Up to 3 offending lines, trimmed, so the UI can point at them.
function show(lines: string[]) {
  return lines.slice(0, 3).map((l) => (l.length > 90 ? l.slice(0, 87).trimEnd() + "…" : l));
}

function ratio(n: number, d: number) {
  return d ? n / d : 0;
}

function grade(v: number, good: number, ok: number): Check["status"] {
  return v >= good ? "good" : v >= ok ? "ok" : "bad";
}

export function craftReport(text: string, mode: Mode, pages: number | null): CraftReport {
  const bullets = bulletLines(text);
  const n = bullets.length;
  const noVerb = bullets.filter((b) => !VERBS.has(firstWord(b)));
  const noNum = bullets.filter((b) => !NUMBER.test(b.replace(YEAR, "")));
  const verbHits = n - noVerb.length;
  const numHits = n - noNum.length;
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const weakLines = lines.filter((l) => new RegExp(WEAK.source, "i").test(l));
  const buzzLines = lines.filter((l) => new RegExp(BUZZ.source, "i").test(l));
  const weak = [...new Set((text.match(WEAK) ?? []).map((w) => w.toLowerCase()))];
  const weakCount = (text.match(WEAK) ?? []).length;
  const buzz = [...new Set((text.match(BUZZ) ?? []).map((w) => w.toLowerCase()))];
  const words = text.split(/\s+/).filter(Boolean).length;
  const avgLen = n ? Math.round(bullets.reduce((s, b) => s + b.split(/\s+/).length, 0) / n) : 0;
  const pronouns = mode === "resume" ? (text.match(/\b(I|me|my)\b/g) ?? []).length : 0;

  const verbR = ratio(verbHits, n);
  const numR = ratio(numHits, n);

  const checks: Check[] = [];
  const pts: number[] = [];

  checks.push({
    label: "Action verbs",
    value: `${verbHits}/${n} lines`,
    status: grade(verbR, 0.75, 0.45),
    tip: verbR >= 0.75 ? "Strong openers." : "Open every bullet with a verb. Built. Led. Sold.",
    examples: verbR < 1 ? show(noVerb) : [],
  });
  pts.push(25 * Math.min(1, verbR / 0.8));

  checks.push({
    label: "Numbers",
    value: `${numHits}/${n} lines`,
    status: grade(numR, 0.6, 0.3),
    tip: numR >= 0.6 ? "Proof on most lines." : "Half your bullets need a number. %, $, count.",
    examples: numR < 1 ? show(noNum) : [],
  });
  pts.push(25 * Math.min(1, numR / 0.6));

  checks.push({
    label: "Weak phrases",
    value: weakCount ? weak.slice(0, 3).map((w) => `“${w}”`).join(", ") : "None",
    status: weakCount === 0 ? "good" : weakCount <= 2 ? "ok" : "bad",
    tip: weakCount ? "Helped = didn't own it. Say what you did." : "Clean.",
    examples: show(weakLines),
  });
  pts.push(15 * Math.max(0, 1 - weakCount / 5));

  checks.push({
    label: "Buzzwords",
    value: buzz.length ? buzz.slice(0, 3).map((w) => `“${w}”`).join(", ") : "None",
    status: buzz.length === 0 ? "good" : buzz.length === 1 ? "ok" : "bad",
    tip: buzz.length ? "Show it, don't claim it." : "Clean.",
    examples: show(buzzLines),
  });
  pts.push(10 * Math.max(0, 1 - buzz.length / 3));

  if (mode === "resume") {
    const pageOk = pages === null ? words >= 300 && words <= 800 : pages === 1;
    const lenStatus: Check["status"] = pageOk ? "good" : words < 200 || words > 1000 ? "bad" : "ok";
    checks.push({
      label: "Length",
      value: pages ? `${pages} page${pages > 1 ? "s" : ""}, ${words} words` : `${words} words`,
      status: lenStatus,
      tip: words < 300 ? "Thin. Add projects." : pages && pages > 1 ? "One page. Cut." : words > 800 ? "Too long. Cut." : "Right size.",
    });
    pts.push(lenStatus === "good" ? 10 : lenStatus === "ok" ? 5 : 0);

    const sections = ["education", "experience", "skills", "(projects|leadership|activities|involvement)"];
    const found = sections.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(text)).length;
    checks.push({
      label: "Sections",
      value: `${found}/4`,
      status: grade(found, 4, 3),
      tip: found >= 4 ? "Standard layout." : "Need Education, Experience, Projects, Skills.",
    });
    pts.push(5 * (found / 4));

    const contact = [/[\w.+-]+@[\w-]+\.[\w.]+/, /\+?\d[\d\s().-]{8,}\d/, /linkedin\.com/i].filter((r) => r.test(text)).length;
    checks.push({
      label: "Contact",
      value: `${contact}/3`,
      status: grade(contact, 3, 2),
      tip: contact >= 3 ? "Email, phone, LinkedIn." : "Add email, phone and LinkedIn URL.",
    });
    pts.push(5 * (contact / 3));
  } else {
    const headline = /\b(student at|aspiring|seeking|looking for)\b/i.test(text.slice(0, 300));
    checks.push({
      label: "Headline",
      value: headline ? "Generic" : "Specific",
      status: headline ? "bad" : "good",
      tip: headline ? "“Student at” wastes the top line." : "Says what you do.",
    });
    pts.push(headline ? 0 : 10);
    const about = /\babout\b/i.test(text);
    checks.push({ label: "About", value: about ? "Present" : "Missing", status: about ? "good" : "bad", tip: about ? "Present." : "Write one. 3 lines." });
    pts.push(about ? 10 : 0);
  }

  const lenOk = avgLen >= 10 && avgLen <= 28;
  checks.push({
    label: "Bullet length",
    value: `${avgLen} words avg`,
    status: lenOk ? "good" : avgLen && avgLen <= 35 ? "ok" : "bad",
    tip: avgLen > 28 ? "Too long. One line each." : avgLen < 10 ? "Too short. Add the result." : "Tight.",
    examples: show(bullets.filter((b) => { const w = b.split(/\s+/).length; return w > 30 || w < 8; })),
  });
  pts.push(lenOk ? 5 : 2);

  if (pronouns > 0) {
    checks.push({
      label: "First person",
      value: `${pronouns}×`,
      status: "bad",
      tip: "Drop I, me, my.",
      examples: show(lines.filter((l) => /\b(I|me|my)\b/.test(l))),
    });
    pts.push(-3);
  }

  const max = mode === "resume" ? 120 : 110;
  const score = Math.round(Math.max(0, Math.min(100, (pts.reduce((a, b) => a + b, 0) / max) * 100)));
  const weakBullets = bullets.filter((b) => !VERBS.has(firstWord(b)) || !NUMBER.test(b.replace(YEAR, ""))).length;
  return { score: n === 0 ? Math.min(score, 30) : score, checks, pages, weakBullets };
}

// Ben gate: his name in the header AND something only his resume has.
// Any other Ben, or any other Singer, gets graded straight.
const BEN_NAME = /\b(benjamin|ben)\s+(\w\.?\s+)?singer\b/i;
const BEN_MARKERS = /\b(flexoptix|nothing ai|babson)\b/i;

export function isBenProfile(text: string) {
  const header = text.slice(0, 400);
  return BEN_NAME.test(header) && BEN_MARKERS.test(text);
}

// Drop evidence quotes the model made up.
export function inText(quote: string, text: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[“”"'‘’]/g, "").replace(/\s+/g, " ").trim();
  return norm(text).includes(norm(quote));
}
