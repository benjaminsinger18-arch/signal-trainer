// AI language in an About: stock phrasing that chat models overuse. It flags wording, not who
// wrote it: nobody can prove that from text. Each hit is his exact words, so he can fix it.
const TELLS: RegExp[] = [
  /\b(proven )?track record\b/gi,
  /\bresults?[- ](driven|oriented)\b/gi,
  /\bdetail[- ]oriented\b/gi,
  /\bpassionate about\b/gi,
  /\b(driving|drive|deliver(ing)?|mak(e|ing)) (a )?(meaningful |real |lasting |measurable |tangible )?(impact|value|results|change|innovation|growth)\b/gi,
  /\b(ever|rapidly|constantly)[- ](evolving|changing)\b/gi,
  /\bfast[- ]paced\b/gi,
  /\bdynamic (environment|team|professional|leader)s?\b/gi,
  /\bat the (intersection|forefront|heart) of\b/gi,
  /\b(leverag|harness|foster|empower|elevat|spearhead|underscor|showcas|delv|synergi[sz])(e|es|ed|ing)?\b/gi,
  /\bunlock(s|ed|ing)? (the |their |your |new |transformational |full )*(potential|growth|value|opportunit(y|ies)|possibilities)\b/gi,
  /\b(seamless(ly)?|multifaceted|tapestry|pivotal|testament to|transformative|transformational|cutting[- ]edge|unparalleled|game[- ]chang(er|ing)|thought leader)\b/gi,
  /\bbridg(e|es|ing) the gap\b/gi,
  /\bthriv(e|es|ing) (in|on|at)\b/gi,
  /\b(a )?deep (passion|understanding|commitment|expertise)\b/gi,
  /\b(strong|excellent|exceptional) (communication|interpersonal|leadership|analytical) skills\b/gi,
  /\bnot (just|only|merely)\b[^.!?\n]{2,60}\b(but|it'?s|it is)\b/gi,
  /\bit'?s not about\b[^.!?\n]{2,60}[.;,] ?it'?s about\b/gi,
  /\bwhether (it'?s|you'?re|through)\b[^.!?\n]{2,60}\bor\b/gi,
  /\blet'?s (connect|collaborate|build something)\b/gi,
];
// The AI hit: this many points off the grade at 100% AI, scaled by the About's AI %. Under
// AI_FREE_UNDER it costs nothing (Ben, 2026-12-22).
export const AI_HIT_MAX = 3;
export const AI_FREE_UNDER = 30;
export const aiHit = (percent: number) => (percent < AI_FREE_UNDER ? 0 : (AI_HIT_MAX * Math.min(100, percent)) / 100);

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// quoted: phrases the About pass picked out. They count only when they are really his words. A number makes it a fact.
export function aiPhrases(about: string, quoted: string[] = []): string[] {
  const out: string[] = [];
  const add = (p: string) => {
    const k = key(p);
    if (k && !out.some((o) => key(o).includes(k) || k.includes(key(o)))) out.push(p.replace(/\s+/g, " ").trim());
  };
  for (const re of TELLS) for (const m of about.matchAll(re)) add(m[0]);
  const flat = ` ${key(about)} `;
  for (const q of quoted) if (!/\d/.test(q) && key(q).split(" ").length <= 12 && flat.includes(` ${key(q)} `)) add(q);
  return out.slice(0, 8);
}
