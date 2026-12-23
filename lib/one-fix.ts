import type { Grade } from "./schema";
import { PILLARS, pillarOf } from "./pillars";

// One line, one rewrite. The passes that write Start here, Rewrites, Checks, Why and By section
// don't see each other, so the same line could come back with four different new versions. The
// first one, in that order, is used everywhere.

const flat = (s?: string) => (s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const long = (s: string) => s.split(" ").length >= 4;

type Pair = { before: string; after: string };

function pairs(g: Grade): Pair[] {
  const all: Pair[] = [
    ...(g.startHere ?? []).map((s) => ({ before: s.before ?? "", after: s.after })),
    ...(g.rewrites ?? []).map((r) => ({ before: r.before, after: r.after })),
    ...(g.craft?.checks ?? []).flatMap((c) => (c.fix && c.status !== "good" ? [{ before: c.fix.before ?? "", after: c.fix.after }] : [])),
  ];
  const seen = new Set<string>();
  return all.filter((p) => flat(p.before) && p.after.trim() && !seen.has(flat(p.before)) && seen.add(flat(p.before)));
}

// Advice that swaps wording: `Change "x" to "y"`. Plain advice about a line is left alone.
const SWAP = /["“'‘][^"”]+["”'’]\s*(?:to|as|with|into|→|->)\s*:?\s*["“'‘]/i;

export function oneFix(grade: Grade): Grade {
  const known = pairs(grade);
  if (!known.length) return grade;
  const by = new Map(known.map((p) => [flat(p.before), p.after]));
  const text = (fix: string) => {
    const f = flat(fix);
    const p = SWAP.test(fix) ? known.find((x) => long(flat(x.before)) && f.includes(flat(x.before))) : undefined;
    return p && !f.includes(flat(p.after)) ? `Change "${p.before.trim()}" to "${p.after.trim()}"` : fix;
  };
  const g = structuredClone(grade);
  g.rewrites = (g.rewrites ?? []).map((r) => ({ ...r, after: by.get(flat(r.before)) ?? r.after }));
  g.craft?.checks.forEach((c) => {
    if (c.fix) c.fix.after = by.get(flat(c.fix.before)) ?? c.fix.after;
  });
  PILLARS[g.mode ?? "resume"].forEach((p) => {
    const x = pillarOf(g, p.key);
    if (x?.fix) x.fix = text(x.fix);
  });
  g.sections?.forEach((s) => (s.fix = text(s.fix)));
  return g;
}

// A cut is done once a fix replaces the line it sits in. One or two words ("Excel") can sit in
// many lines, so those stay.
export function openCuts(grade: Grade) {
  const li = grade.mode === "linkedin" && "headline" in grade ? grade : null;
  const gone = [
    ...pairs(grade).map((p) => flat(p.before)),
    ...(li && !li.headline.keep && li.headline.options[0] ? [flat(li.headline.current)] : []),
    ...(li && !li.aboutOpening.keep && li.aboutOpening.after ? [flat(li.aboutOpening.current)] : []),
  ];
  return (grade.cut ?? []).filter((c) => {
    const t = flat(c.text);
    return !gone.some((b) => b === t || (t.split(" ").length >= 3 && b.includes(t)));
  });
}
