// Is this text a resume, a LinkedIn profile, or neither? Runs before any model call,
// so junk gets an instant answer and costs nothing. Lenient on purpose: it only
// blocks text that clearly isn't a profile.

import type { Mode } from "./pillars";

export type Verdict =
  | { ok: true }
  | { ok: false; kind: "short" | "notProfile"; message: string }
  | { ok: false; kind: "wrongTab"; message: string; switchTo: Mode };

// Section names both kinds of profile use. Matched as Title Case or UPPER CASE words,
// since a cover letter or article says "experience" mid-sentence, in lower case.
const SECTIONS = [
  "Education", "Experience", "Work Experience", "Professional Experience", "Skills", "Technical Skills", "Top Skills",
  "Projects", "Leadership", "Activities", "Summary", "About", "Certifications", "Licenses", "Honors", "Awards",
  "Volunteering", "Interests", "Languages", "Publications", "Coursework", "Employment",
];

// Things only a LinkedIn page or its PDF export says.
const LINKEDIN_MARKS = [
  /\b\d[\d,]*\+?\s+connections\b/i,
  /\b\d[\d,]*\s+followers\b/i,
  /\bContact info\b/,
  /\bShow all\b/,
  /\bEndorse(d|ments)?\b/,
  /\bTop Skills\b/,
  /\(LinkedIn\)/,
  /\bPage \d+ of \d+\b/,
  /\(\d+ (months?|years?)( \d+ months?)?\)/, // the PDF export's "(3 months)"
  /^Honors-Awards$/m, // the PDF export's own heading
  /^\s*(Activity|Featured|Recommendations|Licenses & certifications)\s*$/m,
  /\b\d+\s+(yrs?|mos?)\b/,
  /\bOpen to work\b/i,
  /·\s*(1st|2nd|3rd)\b/,
];

function sectionCount(text: string) {
  return SECTIONS.filter((s) => new RegExp(`(^|\\n|\\s)(${s}|${s.toUpperCase()}):?(?=\\s|$)`).test(text)).length;
}

export function detectKind(text: string, mode: Mode): Verdict {
  const t = text.trim();
  const words = t.split(/\s+/).filter(Boolean).length;
  const noun = mode === "linkedin" ? "LinkedIn profile" : "resume";

  if (words < 40)
    return {
      ok: false,
      kind: "short",
      message:
        mode === "linkedin"
          ? `That's only ${words} words. Open your profile, press Cmd+A then Cmd+C, and paste the whole page.`
          : `That's only ${words} words, too little to grade. Paste the whole resume or upload the file.`,
    };

  const sections = sectionCount(t);
  const li = LINKEDIN_MARKS.filter((r) => r.test(t)).length;
  const contact = /[\w.+-]+@[\w-]+\.[\w.]+/.test(t) || /\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/.test(t);
  const years = (t.match(/\b(19[89]\d|20[0-4]\d)\b/g) ?? []).length;
  const school = /\b(University|College|Institute|School|GPA|B\.?S\.?|B\.?A\.?|Bachelor|Master|MBA|Ph\.?D)\b/.test(t);
  const bullets = (t.match(/^\s*[•●▪◦·\-*–]\s+\S/gm) ?? []).length;
  const profileLike = sections + (contact ? 1 : 0) + (years >= 2 ? 1 : 0) + (school ? 1 : 0) + (bullets >= 3 ? 1 : 0) + Math.min(li, 2);

  if (profileLike < 3 && sections < 2)
    return {
      ok: false,
      kind: "notProfile",
      message: `This doesn't look like a ${noun}. It has no ${mode === "linkedin" ? "Experience, Education or About sections" : "Experience, Education or Skills sections"}. Paste your ${noun} and try again.`,
    };

  // The right kind of document, wrong tab.
  if (mode === "resume" && li >= 3)
    return { ok: false, kind: "wrongTab", switchTo: "linkedin", message: "This looks like a LinkedIn profile, not a resume. LinkedIn gets its own grade." };
  if (mode === "linkedin" && li === 0 && (contact || bullets >= 3))
    return { ok: false, kind: "wrongTab", switchTo: "resume", message: "This looks like a resume, not a LinkedIn profile. Resumes get their own grade." };

  return { ok: true };
}
