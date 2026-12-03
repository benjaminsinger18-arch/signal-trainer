// How competitive each city is for a job, from U.S. Bureau of Labor Statistics data
// (OEWS, May 2025: data/oews-metros.json, built by scripts/build-markets.mjs).
// A city ranks high when the job is both concentrated there (location quotient: its share
// of local jobs vs. its share of all U.S. jobs) and the local pool is big. That's where
// the most selective employers cluster and where the strongest applicants go.
import oews from "../data/oews-metros.json";

type Metro = { total: number; soc: Record<string, number | null> };
const national = oews.national as Metro;
const metros = oews.metros as Record<string, Metro>;

function strength(codes: string[], city: string) {
  const m = metros[city];
  const us = codes.reduce((a, c) => a + (national.soc[c] ?? 0), 0);
  const here = codes.reduce((a, c) => a + (m?.soc[c] ?? 0), 0);
  if (!m || !us || !here) return null;
  const lq = here / m.total / (us / national.total);
  const share = (here / us) * 100; // % of the country's jobs of this kind
  return { lq, share, score: lq * Math.sqrt(share) };
}

// Tier 1: at least half the top city's strength and really concentrated (LQ 1.3+), so a
// job spread evenly across the country doesn't make every city "most competitive".
// Tier 3: under a quarter of the top city's strength, or less concentrated than the U.S.
export function tierFor(codes: string[], city: string): { tier: 1 | 2 | 3; why: string } | null {
  if (!codes.length) return null;
  const s = strength(codes, city);
  if (!s) return null;
  const top = Math.max(...Object.keys(metros).map((c) => strength(codes, c)?.score ?? 0));
  const tier = s.score >= 0.5 * top && s.lq >= 1.3 ? 1 : s.score >= 0.25 * top && s.lq >= 0.9 ? 2 : 3;
  const why = `${s.share.toFixed(1)}% of U.S. jobs like this, ${s.lq.toFixed(1)}× as concentrated as the U.S. average (BLS, May 2025)`;
  return { tier, why };
}
