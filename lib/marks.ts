import { pillarOf } from "./pillars";

type PillarScore = ReturnType<typeof pillarOf>;
// Lines from his own profile that explain the grade, shown under the pillar bars. Only clear
// examples: a good line from a pillar rated GOOD_AT or more, a bad line from one under BAD_UNDER.
// Anything in between is neither good nor bad and is never shown. The score compared is the
// same number shown next to the line. Picked on the server (grade.marks) and checked again
// in the page.

export const GOOD_AT = 85;
export const BAD_UNDER = 66;

// Pillars scored on what the work lines say.
const LINE_PILLARS = new Set(["signal", "agency", "ownership", "proof", "credibility"]);

export type Mark = { pillar: string; score: number; text: string; bad: boolean };

export const clearMark = (m: Mark) => (m.bad ? m.score < BAD_UNDER : m.score >= GOOD_AT);

// Strong = evidence from his best pillars; weak = only lines the grader rated below the bar
// (the rewrites' "before" lines). Evidence for a low pillar can be a strong line ("Closed $900K
// ARR at 115% of quota" quoted under a weak Intelligence), so it is never shown as bad.
// Layout pillars quote headings, so skip them.
export function markedLines(
  grade: { overall: { score: number }; rewrites?: { before: string }[] },
  keys: readonly { key: string }[],
  max = 8
): Mark[] {
  const seen = new Set<string>();
  // A line the grader wants rewritten is never shown as strong.
  const weak = new Set((grade.rewrites ?? []).map((r) => r.before.replace(/^\s*[•●▪◦■\-–*·➢►]\s*/, "").trim()));
  const fresh = (text: string) => text.split(/\s+/).length >= 5 && !seen.has(text) && Boolean(seen.add(text));
  const pillars = keys
    .filter((p) => p.key !== "presentation" && p.key !== "story")
    .map((p) => ({ key: p.key, g: pillarOf(grade, p.key) as PillarScore | undefined }))
    .filter((x): x is { key: string; g: PillarScore } => !!x.g && typeof x.g.score === "number")
    .sort((a, b) => b.g.score - a.g.score);
  const good: Mark[] = pillars
    .flatMap((x) => (x.g.evidence ?? []).map((text) => ({ pillar: x.key, score: x.g.score, text, bad: false })))
    .filter((m) => !weak.has(m.text.trim()))
    .filter(clearMark)
    .filter((m) => fresh(m.text));
  // The pillar a weak line really hurts: the low one that names the line, else the low one about
  // work lines. No such pillar means no tag fits, so the line isn't shown.
  const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const low = [...pillars].reverse().filter((x) => x.g.score < BAD_UNDER);
  const hurts = (text: string) => {
    const t = flat(text);
    const names = (s?: string) => Boolean(s && flat(s).split(" ").length >= 3 && (flat(s).includes(t) || t.includes(flat(s))));
    return low.find((x) => [...(x.g.evidence ?? []), x.g.why, x.g.fix].some(names)) ?? low.find((x) => LINE_PILLARS.has(x.key));
  };
  const bad: Mark[] = [
    ...(grade.rewrites ?? []).filter((r) => r.before.trim()).flatMap((r) => {
      const text = r.before.replace(/^\s*[•●▪◦■\-–*·➢►]\s*/, "");
      const p = hurts(text);
      return p ? [{ pillar: p.key, score: p.g.score, text, bad: true }] : [];
    }),
  ]
    .filter(clearMark)
    .filter((m) => fresh(m.text));
  const s = grade.overall.score;
  const list = s >= 85 ? [...good, ...bad.slice(0, 1)] : s < 70 ? [...bad, ...good.slice(0, 1)] : interleave(good, bad);
  return list.slice(0, max);
}

function interleave<T>(a: T[], b: T[]) {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean) as T[];
}

// What the page shows: the server's pick (or a fresh pick for grades saved before it), only
// clear examples.
export function marksOf(grade: { overall: { score: number }; rewrites?: { before: string }[]; marks?: Mark[] }, keys: readonly { key: string }[], max = 8) {
  return (grade.marks ?? markedLines(grade, keys, max))
    .map((m) => ({ ...m, score: (pillarOf(grade, m.pillar) as PillarScore | undefined)?.score ?? m.score }))
    .filter(clearMark)
    .slice(0, max);
}
