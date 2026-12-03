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

// The major, as written: "BS Finance", "B.A. in Economics", "Bachelor of Science - BS, Finance",
// "Major: Computer Science", "Finance major". Null when the page doesn't say.
const FIELD = String.raw`([A-Z][A-Za-z]+(?:\s+(?:and|&)\s+[A-Z][A-Za-z]+|\s+[A-Z][A-Za-z]+){0,3})`;
const MAJOR_PATTERNS = [
  new RegExp(String.raw`\bMajors?\s*(?:in|:)\s*` + FIELD),
  new RegExp(String.raw`\bConcentrat(?:ion|ing)\s*(?:in|:)\s*` + FIELD),
  new RegExp(String.raw`\bBachelor(?:'s)?(?: of [A-Z][a-z]+(?: [A-Z][a-z]+)?)?\s*(?:-\s*[A-Z.]+\s*)?(?:,|in|:)\s*` + FIELD),
  new RegExp(String.raw`\b(?:B\.?S\.?|B\.?A\.?|BBA|BSBA|BSc)\b\.?\s*(?:in\s+|,\s*|:\s*)?` + FIELD),
  new RegExp(FIELD + String.raw`\s+(?:major|Major)\b`),
  // A headline like "Finance @ State University". Last, since it's the loosest.
  new RegExp(FIELD + String.raw`\s+(?:@|at)\s+(?:[A-Z][\w.&'-]*\s+){0,4}(?:University|College)\b`),
];
const NOT_A_MAJOR = /^(GPA|Expected|May|June|December|Dec|Class|University|College|Candidate|Degree|Honors|Minor|Of|In|And|Student|Senior|Junior|Sophomore|Freshman|Undergraduate|Graduate|Alumni|Alumnus|Studying)\b/;

export function readMajor(text: string): string | null {
  for (const re of MAJOR_PATTERNS) {
    for (const line of text.split("\n")) {
      const m = line.match(re);
      if (!m) continue;
      // Stop at dates, GPA, a school name or punctuation that ends the field.
      const field = m[1].split(/\s+(?=GPA|Expected|Minor|University|College|School|Cum|Magna|Summa|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b|\d)/)[0].trim();
      if (field.length > 2 && !NOT_A_MAJOR.test(field)) return field;
    }
  }
  // A bare business degree with no field after it.
  if (/\b(BBA|BSBA)\b/.test(text)) return "Business";
  return null;
}
