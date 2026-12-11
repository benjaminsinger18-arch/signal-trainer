import { has, type KeywordHit, type Place } from "./linkedin";
// Splits resume text into sections, entries and bullets, so each rule only looks at the
// part it applies to. Education lines ("GPA 3.87 | Summa Cum Laude"), coursework and
// skills are facts, not bullets: verb, number and length rules never see them.
// Handles bullet-glyph resumes and paragraph-style ones (Harvard's samples use both).

export type SectionKind = "education" | "experience" | "leadership" | "projects" | "skills" | "coursework" | "honors" | "summary" | "other";

export type Entry = { section: SectionKind; header: string[]; end: number | null; bullets: string[] };
export type ResumeParts = {
  header: string[]; // name and contact lines above the first section
  sections: { kind: SectionKind; heading: string; lines: string[] }[];
  order: SectionKind[]; // section kinds in the order they appear, each once
  entries: Entry[]; // roles in Experience, Leadership and Projects
  bullets: string[]; // every work bullet, each once
  headings: number; // how many section headings were found; under 2 means the text couldn't be read as a resume
};

// Keyed by the heading's letters only, so "RELEVANT COURSEWORK", "Relevant Coursework:" and
// "RELEVANTCOURSEWORK" (a PDF that lost its spaces) all match.
const HEADINGS: Record<string, SectionKind> = {};
const add = (kind: SectionKind, names: string) =>
  names.split("|").forEach((n) => (HEADINGS[n.toLowerCase().replace(/[^a-z]/g, "")] = kind));
add("education", "Education|Academic Background|Education & Honors|Education and Honors");
add(
  "experience",
  "Experience|Work Experience|Professional Experience|Employment Experience|Employment|Relevant Experience|Internships|Internship Experience|Work History|Business Experience|Finance Experience|Industry Experience|Additional Experience|Other Experience|Selected Experience|Research Experience|Teaching Experience"
);
add(
  "leadership",
  "Leadership|Leadership Experience|Leadership & Activities|Leadership and Activities|Leadership & Involvement|Leadership & Volunteer Experience|Leadership and Volunteer Experience|Activities|Extracurricular Activities|Extracurriculars|Involvement|Campus Involvement|Volunteer Experience|Volunteering|Community Service|Public Service Experience|Entrepreneurship|Entrepreneurial Experience|Performing Arts Experience|Athletics"
);
add("projects", "Projects|Technical Projects|Selected Projects|Academic Projects|Personal Projects|Technical Skills & Projects|Skills & Projects");
add(
  "skills",
  "Skills|Technical Skills|Skills & Interests|Skills and Interests|Skills & Certifications|Skills, Certifications & Interests|Skills, Activities & Interests|Additional Information|Additional|Interests|Languages|Certifications|Certifications & Skills|Tools|Skills & Languages"
);
add("coursework", "Relevant Coursework|Coursework|Selected Coursework");
add("honors", "Honors|Honors & Awards|Honors and Awards|Awards|Awards & Honors|Honors & Activities");
add("summary", "Summary|Profile|Professional Summary|Objective|Career Objective");

const WORK: SectionKind[] = ["experience", "leadership", "projects"];
const GLYPH = /^\s*[•●▪◦■\-–*·➢►]\s*/;
const MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|summer|fall|spring|winter";
// A date or date range: "June 2023", "May - August 2026", "2022 – 2026", "20XX", "Present".
const DATE = new RegExp(`\\b((${MONTHS})\\.?\\s*(19|20)(\\d{2}|xx|yy)|(19|20)(\\d{2}|xx|yy)\\b|present|current)`, "i");
const YEAR = /\b(19|20)\d{2}\b|\bpresent\b|\bcurrent\b/gi;

function headingOf(line: string): SectionKind | null {
  const raw = line.replace(/:$/, "").trim();
  if (!raw || raw.length > 48 || /\d/.test(raw) || /[.!?]$/.test(raw)) return null;
  const exact = HEADINGS[raw.toLowerCase().replace(/[^a-z]/g, "")];
  if (exact) return exact;
  // Unlisted headings ("SKILLS, AWARDS & INTERESTS", "Work & Leadership Experience"): an
  // all-caps or title-case line of up to 6 words, named by its first keyword.
  const w = raw.split(/\s+/);
  const titled = raw === raw.toUpperCase() || w.every((x) => /^([A-Z&,]|and$|of$)/.test(x));
  if (w.length > 6 || !titled || !/[A-Za-z]/.test(raw)) return null;
  const k = raw.toLowerCase();
  const order: [RegExp, SectionKind][] = [
    [/\beducation\b/, "education"],
    [/\bcoursework\b/, "coursework"],
    [/\bskills?\b|\binterests\b|\blanguages\b|\bcertifications?\b/, "skills"],
    [/\bprojects?\b/, "projects"],
    [/\bleadership\b|\bactivities\b|\bvolunteer|\binvolvement\b|\bextracurricular/, "leadership"],
    [/\bexperience\b|\bemployment\b|\binternships?\b/, "experience"],
    [/\bhonou?rs\b|\bawards\b/, "honors"],
  ];
  return order.find(([re]) => re.test(k))?.[1] ?? null;
}

// Last year in a header ("June - August 2026" → 2026, "2024 - Present" → current year + 1).
function endYear(lines: string[]) {
  const years = lines.join(" ").match(YEAR);
  if (!years) return null;
  const last = years[years.length - 1].toLowerCase();
  return /present|current/.test(last) ? new Date().getFullYear() + 1 : Number(last);
}

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Header lines name the org, title, place and dates. They're short or carry a date, and they
// aren't sentences.
function isHeaderLine(l: string) {
  if (GLYPH.test(l)) return false;
  const w = words(l);
  if (DATE.test(l) && w <= 20) return true;
  if (w <= 7 && !/[.;]$/.test(l)) return true;
  // "Harvard Undergraduate Women in Business (WIB) Cambridge, MA": an org and its city.
  if (w <= 12 && !/[.;]$/.test(l) && /(,\s*[A-Z]{2}|\bRemote)$/.test(l)) return true;
  // "GOOGLE | Software Engineering Intern | Mountain View, CA"
  return /\|/.test(l) && w <= 20;
}

// Split a paragraph-style description into sentences, each judged like a bullet.
function sentences(p: string) {
  return p
    .split(/(?<=[.;])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter((s) => words(s) >= 3);
}

export function parseResume(text: string): ResumeParts {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const header: string[] = [];
  const sections: ResumeParts["sections"] = [];
  for (const l of lines) {
    const kind = headingOf(l);
    if (kind) sections.push({ kind, heading: l, lines: [] });
    else if (sections.length) sections[sections.length - 1].lines.push(l);
    else header.push(l);
  }

  const entries: Entry[] = [];
  for (const s of sections.filter((x) => WORK.includes(x.kind))) {
    let cur: Entry | null = null;
    // Lines of the description being read: a glyph bullet and its wrapped lines, or a paragraph.
    let buf: string[] = [];
    let glyph = false;
    const flush = () => {
      if (!cur || !buf.length) return (buf = []);
      const joined = buf.join(" ").replace(/\s+/g, " ").trim();
      cur.bullets.push(...(glyph ? [joined] : sentences(joined)));
      buf = [];
    };
    for (const raw of s.lines) {
      const isGlyph = GLYPH.test(raw);
      const l = raw.replace(GLYPH, "").trim();
      if (isGlyph) {
        flush();
        if (!cur) entries.push((cur = { section: s.kind, header: [], end: null, bullets: [] }));
        buf = [l];
        glyph = true;
        continue;
      }
      if (isHeaderLine(l) && !(buf.length && /^[a-z]/.test(l))) {
        flush();
        // A header line after description text starts the next role.
        if (!cur || cur.bullets.length) entries.push((cur = { section: s.kind, header: [], end: null, bullets: [] }));
        cur.header.push(l);
        continue;
      }
      // Description text: continues the open bullet or paragraph, or starts a paragraph.
      if (!buf.length) glyph = false;
      if (!cur) entries.push((cur = { section: s.kind, header: [], end: null, bullets: [] }));
      buf.push(l);
    }
    flush();
  }
  entries.forEach((e) => (e.end = endYear(e.header)));

  const seen = new Set<string>();
  const bullets = entries
    .flatMap((e) => e.bullets)
    .filter((b) => {
      const k = b.toLowerCase().replace(/\W+/g, " ").trim();
      return words(b) >= 3 && (seen.has(k) ? false : (seen.add(k), true));
    });

  return {
    header,
    sections,
    order: [...new Set(sections.map((s) => s.kind))],
    entries: entries.filter((e) => e.header.length || e.bullets.length),
    bullets,
    headings: sections.length,
  };
}

// Lines that belong to Education, Skills or Coursework: never rewritten as action bullets.
export function factLines(p: ResumeParts) {
  return p.sections.filter((s) => ["education", "skills", "coursework", "honors"].includes(s.kind)).flatMap((s) => s.lines);
}

// Where each target skill shows up on a resume: work bullets or the Skills section. Server-side,
// so it can't be made up. Same shape as LinkedIn's search terms.
// The text behind each column: work sections (headers and bullets) vs everything else he lists
// (Skills, coursework, summary, honors, and heading lines that carry items: "Technical Skills: Python, SQL").
export function resumePlaces(text: string): Partial<Record<Place, string>> {
  const p = parseResume(text);
  const work = p.sections.filter((s) => WORK.includes(s.kind)).flatMap((s) => s.lines);
  const workSet = new Set(work.map((l) => l.trim()));
  // Not readable as a resume: search the whole page for both.
  if (p.headings < 2) return { experience: text, skills: text };
  return { experience: work.join("\n"), skills: text.split("\n").filter((l) => !workSet.has(l.trim())).join("\n") };
}

export function resumeKeywordCoverage(terms: string[], text: string): KeywordHit[] {
  const where = resumePlaces(text);
  return [...new Set(terms.map((t) => t.trim()).filter(Boolean))].slice(0, 12).map((term) => ({
    term,
    in: (Object.keys(where) as Place[]).filter((k) => has(where[k] ?? "", term)),
  }));
}
