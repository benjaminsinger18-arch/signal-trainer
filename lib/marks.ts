import { pillarOf } from "./pillars";

type PillarScore = ReturnType<typeof pillarOf>;
// Lines from his own profile that explain the grade, shown under the pillar bars. Only clear
// examples: a good line from a pillar rated GOOD_AT or more, a bad line from one under BAD_UNDER.
// Anything in between is neither good nor bad and is never shown. The score compared is the
// same number shown next to the line. Picked on the server (grade.marks) and checked again
// in the page.

export const GOOD_AT = 85;
export const BAD_UNDER = 66;

export type Mark = { pillar: string; score: number; text: string; bad: boolean };

export const clearMark = (m: Mark) => (m.bad ? m.score < BAD_UNDER : m.score >= GOOD_AT);

// Strong = evidence from his best pillars; weak = evidence from his lowest pillars and the lines
// the rewrites flag. Layout pillars quote headings, so skip them.
export function markedLines(
  grade: { overall: { score: number }; rewrites?: { before: string }[] },
  keys: readonly { key: string }[],
  max = 8
): Mark[] {
  const seen = new Set<string>();
  const fresh = (text: string) => text.split(/\s+/).length >= 5 && !seen.has(text) && Boolean(seen.add(text));
  const pillars = keys
    .filter((p) => p.key !== "presentation" && p.key !== "story")
    .map((p) => ({ key: p.key, g: pillarOf(grade, p.key) as PillarScore | undefined }))
    .filter((x): x is { key: string; g: PillarScore } => !!x.g && typeof x.g.score === "number")
    .sort((a, b) => b.g.score - a.g.score);
  const good: Mark[] = pillars
    .flatMap((x) => (x.g.evidence ?? []).map((text) => ({ pillar: x.key, score: x.g.score, text, bad: false })))
    .filter(clearMark)
    .filter((m) => fresh(m.text));
  const low = [...pillars].reverse();
  const bad: Mark[] = [
    ...low.flatMap((x) => (x.g.evidence ?? []).map((text) => ({ pillar: x.key, score: x.g.score, text, bad: true }))),
    ...(grade.rewrites ?? []).map((r) => ({
      pillar: low[0]?.key ?? "signal",
      score: low[0]?.g.score ?? 0,
      text: r.before.replace(/^\s*[•●▪◦■\-–*·➢►]\s*/, ""),
      bad: true,
    })),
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
