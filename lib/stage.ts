// Where someone is in their career, from the dates on the page: class year while in
// school, years out after. Computed here so the model never guesses it.

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SCHOOL = /\b(University|College|Institute|School of|B\.?S\.?|B\.?A\.?|BBA|Bachelor'?s?|Undergraduate)\b/;
const MONTH_YEAR = /\b(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(20\d\d|19\d\d)\b/gi;

export type Stage = { label: string; known: boolean };
export const UNKNOWN_STAGE = "Not clear from your dates";

// The graduation month (0-11) and year: an "Expected"/"Class of" line first, else the
// latest date on or right after a school line. May is assumed when no month is given.
export function gradDate(text: string): { month: number; year: number } | null {
  const lines = text.split("\n");
  const pick = (s: string) => {
    let best: { month: number; year: number } | null = null;
    for (const m of s.matchAll(MONTH_YEAR)) {
      const d = { month: m[1] ? MONTHS.indexOf(m[1].toLowerCase()) : 4, year: Number(m[2]) };
      if (!best || d.year * 12 + d.month > best.year * 12 + best.month) best = d;
    }
    return best;
  };
  const flagged = text.match(/\b(?:Expected|Anticipated|Graduat(?:ion|ing)|Class of|Grad\.?)\b[^\n]{0,30}/i);
  if (flagged) {
    const d = pick(flagged[0]);
    if (d) return d;
  }
  let best: { month: number; year: number } | null = null;
  lines.forEach((l, i) => {
    if (!SCHOOL.test(l) || /\b(High School)\b/i.test(l)) return;
    // The school line and up to two lines under it, stopping at the next section or a job.
    const near = [l];
    for (const n of lines.slice(i + 1, i + 3)) {
      if (/^\s*(Experience|Work Experience|Skills|Projects|Leadership|Activities|Licenses|Honors)\b/i.test(n) || /\bPresent\b/i.test(n)) break;
      near.push(n);
    }
    const d = pick(near.join(" "));
    if (d && (!best || d.year * 12 + d.month > best.year * 12 + best.month)) best = d;
  });
  return best;
}

export function readStage(text: string, now = new Date()): Stage {
  const g = gradDate(text);
  if (!g) return { label: UNKNOWN_STAGE, known: false };
  const nowM = now.getFullYear() * 12 + now.getMonth();
  const gradM = g.year * 12 + g.month;
  if (gradM > nowM) {
    // School years end in May: from June on, next May's graduates are seniors.
    const seniorYear = now.getMonth() >= 5 ? now.getFullYear() + 1 : now.getFullYear();
    const left = g.year - seniorYear;
    const label = ["College senior", "College junior", "College sophomore", "College freshman"][left] ?? "Incoming college student";
    return { label: `${label}, graduating ${MONTHS[g.month][0].toUpperCase()}${MONTHS[g.month].slice(1)} ${g.year}`, known: true };
  }
  const years = Math.floor((nowM - gradM) / 12);
  return { label: years < 1 ? "Recent graduate" : `${years} year${years === 1 ? "" : "s"} out of school`, known: true };
}
