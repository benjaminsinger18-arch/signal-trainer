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

// No graduation date on the page (common for experienced LinkedIn profiles): years since the
// first full-time job, when that's 3+ years. Under that, still unknown.
function stageFromWork(text: string, now: Date): Stage | null {
  const e = readExperience(text, now);
  if (e.firstJob === null) return null;
  const years = Math.floor((now.getFullYear() * 12 + now.getMonth() - e.firstJob) / 12);
  return years >= 3 ? { label: `${years} years of work experience`, known: true } : null;
}

export function readStage(text: string, now = new Date()): Stage {
  const g = gradDate(text);
  if (!g) return stageFromWork(text, now) ?? { label: UNKNOWN_STAGE, known: false };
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

// Years since school: students and recent grads are 0. Null when there's no graduation date.
export function yearsOut(text: string, now = new Date()): number | null {
  const s = readStage(text, now);
  if (!s.known) return null;
  const m = s.label.match(/^(\d+) years? (?:out|of work)/);
  return m ? Number(m[1]) : 0;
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

// ---- Experience: roles with date ranges ----------------------------------------------

const MON = String.raw`(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?`;
const WHEN = String.raw`(?:${MON}\s+)?(?:19|20)\d\d`;
const RANGE = new RegExp(String.raw`(${WHEN})\s*(?:-|–|—|to)\s*(${WHEN}|Present|Current|Now)`, "i");
const INTERN = /\b(intern(ship)?|summer (analyst|associate|consultant)|co-?op|externship)\b/i;
const CAMPUS = /\b(club|society|association|fraternity|sorority|council|team captain|captain|president|vice president|treasurer|chair|student government|varsity|tutor|teaching assistant|resident assistant)\b/i;

// months: internships and jobs only, overlaps counted once. firstJob: month index of the earliest
// full-time job start (not internships or campus roles), for people with no graduation date.
export type Experience = { roles: number; internships: number; campus: number; jobs: number; months: number; current: boolean; firstJob: number | null };

function toMonth(s: string, end: boolean, now: Date) {
  if (/present|current|now/i.test(s)) return now.getFullYear() * 12 + now.getMonth();
  const y = Number(s.match(/(19|20)\d\d/)![0]);
  const m = s.match(/^[A-Za-z]{3}/);
  const mi = m ? MONTHS.indexOf(m[0].toLowerCase()) : end ? 4 : 8; // a bare year: Sep start, May end
  return y * 12 + Math.max(0, mi);
}

export function readExperience(text: string, now = new Date()): Experience {
  const lines = text.split("\n");
  const out: Experience = { roles: 0, internships: 0, campus: 0, jobs: 0, months: 0, current: false, firstJob: null };
  const worked = new Set<number>();
  lines.forEach((l, i) => {
    const r = l.match(RANGE);
    if (!r) return;
    // The role is the range line plus the two above it (title / employer above dates).
    const ctx = [lines[i - 2] ?? "", lines[i - 1] ?? "", l].join(" ");
    if (SCHOOL.test(ctx) && !/\b(Analyst|Associate|Intern|Assistant|Manager|Engineer|Consultant)\b/.test(ctx)) return; // a degree, not a role
    const start = toMonth(r[1], false, now);
    const end = toMonth(r[2], true, now);
    if (end < start) return;
    out.roles++;
    if (/present|current|now/i.test(r[2])) out.current = true;
    // Months count work only: a club role that's been running for two years isn't experience.
    if (INTERN.test(ctx)) out.internships++;
    else if (CAMPUS.test(ctx)) return void out.campus++;
    else {
      out.jobs++;
      out.firstJob = Math.min(out.firstJob ?? start, start);
    }
    // Two roles held at once are one stretch of work, not double the months.
    for (let m = start; m <= end; m++) worked.add(m);
  });
  out.months = worked.size;
  return out;
}

export function describeExperience(e: Experience) {
  if (!e.roles) return null;
  const n = (k: number, w: string) => (k ? `${k} ${w}${k === 1 ? "" : "s"}` : "");
  const kinds = [n(e.internships, "internship"), n(e.jobs, "job"), n(e.campus, "campus role")].filter(Boolean).join(", ");
  const work = e.months ? `, ${e.months} month${e.months === 1 ? "" : "s"} of work` : "";
  return `${kinds}${work}${e.current ? ", one current" : ""}`;
}

// ---- School and age -----------------------------------------------------------------

const SCHOOL_NAME =
  /\b((?:University|College) of (?:[A-Z][\w.'&-]*)(?:\s+(?:at\s+)?[A-Z][\w.'&-]*){0,3}|(?:[A-Z][\w.'&-]*\s+){1,4}(?:University|College|Institute of Technology|Institute)\b(?:\s+of\s+[A-Z]\w+(?:\s+[A-Z]\w+)?)?)/;

export function readSchool(text: string): string | null {
  for (const l of text.split("\n")) {
    if (/High School/i.test(l)) continue;
    const m = l.match(SCHOOL_NAME);
    if (!m) continue;
    // Trim words that sit before a school name on the same line ("Finance @ State University").
    const name = m[1].replace(/^(?:(?:Student|Studying|Finance|Economics|Senior|Junior|at|@)\s+)+/i, "").trim();
    if (name.split(/\s+/).length >= 2) return name;
  }
  return null;
}

export function readAge(text: string): number | null {
  const m = text.match(/\bAge:?\s*(1[6-9]|[2-6]\d)\b|\b(1[6-9]|[2-6]\d)\s*(?:years old|y\/o|yo)\b/i);
  return m ? Number(m[1] ?? m[2]) : null;
}

// ---- Everything the benchmark is built from -------------------------------------------

export type PeerProfile = { stage: Stage; major: string | null; school: string | null; age: number | null; experience: string | null; missing: string[] };

export function peerProfile(text: string, now = new Date()): PeerProfile {
  const stage = readStage(text, now);
  const major = readMajor(text);
  const school = readSchool(text);
  const experience = describeExperience(readExperience(text, now));
  const missing = [!stage.known && "graduation date", !major && "major", !experience && "dates on your roles"].filter(Boolean) as string[];
  return { stage, major, school, age: readAge(text), experience, missing };
}

// The block the benchmark pass reads. "not listed" is said out loud so the model doesn't fill gaps.
export function peerBlock(p: PeerProfile) {
  return [
    `STAGE: ${p.stage.label}`,
    `MAJOR: ${p.major ?? "not listed"}`,
    `SCHOOL: ${p.school ?? "not listed"}`,
    `AGE: ${p.age ?? "not stated (never guess)"}`,
    `EXPERIENCE (dated roles): ${p.experience ?? "no dated roles"}`,
  ].join("\n");
}
