// His roles, newest first, read off the dates, so the target guess weighs what he does now
// over what he did years ago. Works on resume text and LinkedIn text (page copy or PDF):
// each role is a date-range line ("Jan 2024 - Present", "2022 – 2023") plus the short
// header lines around it (title, company). Education, skills and coursework are skipped.

export type Role = { lines: string[]; start: number; end: number; current: boolean };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SEASONS: Record<string, number> = { spring: 3, summer: 6, fall: 9, autumn: 9, winter: 12 };
const M = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|spring|summer|fall|autumn|winter)[a-z]*\\.?";
const D = `(?:${M}\\s*)?(?:19|20)\\d{2}`;
// A range: "Jan 2024 - Present", "2019 – 2022", "Jun 2022 to Aug 2022", "Summer 2023 - Fall 2023".
export const RANGE = new RegExp(`\\b${D}\\s*(?:-|–|—|to)\\s*(?:${D}|present|current|now)\\b`, "i");
const TOKEN = new RegExp(`\\b(?:${M.replace("(?:", "(")}\\s*)?((?:19|20)\\d{2})\\b|\\b(present|current|now)\\b`, "gi");

const GLYPH = /^\s*[•●▪◦■\-–*·➢►]/;
const SKIP = /^(education|academic background|skills|top skills|technical skills|skills & interests|relevant coursework|coursework|selected coursework|licenses & certifications|certifications|honors|honors & awards|honors-awards|awards|languages|interests)\b/i;
const WORK = /^(experience|work experience|professional experience|employment|internships?|leadership|activities|projects|volunteer|volunteering|about|summary)\b/i;

// Months since year 0 for every date in a line; "Present" is this month.
export function dates(line: string) {
  const out: { v: number; now: boolean }[] = [];
  const today = new Date();
  for (const m of line.matchAll(TOKEN)) {
    if (m[3]) {
      out.push({ v: today.getFullYear() * 12 + today.getMonth() + 1, now: true });
      continue;
    }
    const w = (m[1] ?? "").toLowerCase().replace(/\.$/, "");
    const month = w ? (SEASONS[w] ?? MONTHS.indexOf(w.slice(0, 3)) + 1) : 0;
    out.push({ v: Number(m[2]) * 12 + month, now: false });
  }
  return out;
}

const words = (l: string) => l.split(/\s+/).filter(Boolean).length;
// A header line: short, not a bullet, not a sentence, no date of its own.
const headerLike = (l: string) => words(l) <= 10 && !GLYPH.test(l) && !/[.;]$/.test(l) && !RANGE.test(l) && !SKIP.test(l) && !WORK.test(l);

export function rolesByRecency(text: string): Role[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const roles: Role[] = [];
  let skip = false;
  lines.forEach((l, i) => {
    if (words(l) <= 5 && SKIP.test(l)) return void (skip = true);
    if (words(l) <= 5 && WORK.test(l)) return void (skip = false);
    if (skip || words(l) > 24 || GLYPH.test(l) || !RANGE.test(l)) return;
    const head: string[] = [];
    for (let j = i - 1; j >= Math.max(0, i - 2) && headerLike(lines[j]); j--) head.unshift(lines[j]);
    const next = lines[i + 1];
    if (next && words(next) <= 8 && headerLike(next)) head.push(next);
    const ds = dates(l.match(RANGE)![0]);
    const end = ds[ds.length - 1];
    // A year alone ("2023") ends in December of that year.
    const endV = end.now ? end.v : end.v % 12 === 0 ? end.v + 12 : end.v;
    roles.push({ lines: [...new Set([...head.slice(0, 2), l, ...head.slice(2)])].map((x) => x.slice(0, 140)), start: ds[0].v, end: endV, current: end.now });
  });
  return roles.sort((x, y) => Number(y.current) - Number(x.current) || y.end - x.end || y.start - x.start);
}

// The block the target guess reads before the profile.
export function recencyBlock(text: string, max = 8) {
  const roles = rolesByRecency(text).slice(0, max);
  if (!roles.length) return "";
  const label = (r: Role, i: number) => (r.current ? "CURRENT, weigh most" : i < 2 ? "MOST RECENT" : "older, weigh little");
  return `ROLES, NEWEST FIRST (read off the dates):\n${roles.map((r, i) => `${i + 1}. [${label(r, i)}] ${r.lines.join(" | ")}`).join("\n")}`;
}

// One fact for the grader: is he doing something now, and how long since his last role ended.
// A profile whose latest role ended years ago is stale, which the AI weighs (lib/prompts.ts).
export function recencyFact(text: string) {
  const r = rolesByRecency(text)[0];
  if (!r) return "";
  if (r.current) return "RECENCY (read off the dates by the server): he has a current role.";
  const now = new Date();
  const months = now.getFullYear() * 12 + now.getMonth() + 1 - r.end;
  const years = Math.floor(months / 12);
  const ago = years >= 1 ? `${years} year${years > 1 ? "s" : ""} ago` : `${months} months ago`;
  return `RECENCY (read off the dates by the server): no current role; his latest role ended ${ago}.`;
}

// How many dated roles have no description (no sentence or bullet before the next role), and
// whether the current one is among them. A title alone proves nothing: Proof is capped on it.
export function emptyRoles(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const at: number[] = [];
  let skip = false;
  let stop = lines.length;
  lines.forEach((l, i) => {
    if (words(l) <= 5 && SKIP.test(l)) {
      if (at.length && stop === lines.length) stop = i;
      return void (skip = true);
    }
    if (words(l) <= 5 && WORK.test(l)) return void (skip = false);
    if (!skip && words(l) <= 24 && !GLYPH.test(l) && RANGE.test(l)) at.push(i);
  });
  let empty = 0;
  let currentEmpty = false;
  at.forEach((i, n) => {
    const end = n + 1 < at.length ? at[n + 1] - 2 : stop;
    const body = lines.slice(i + 1, Math.max(i + 1, end));
    const described = body.some((l) => words(l) > 8 || GLYPH.test(l));
    if (!described) {
      empty++;
      if (/\b(present|current|now)\b/i.test(lines[i])) currentEmpty = true;
    }
  });
  return { roles: at.length, empty, currentEmpty };
}
