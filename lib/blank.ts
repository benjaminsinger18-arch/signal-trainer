// A LinkedIn page with nothing on it: no headline (LinkedIn shows "--"), no About, no jobs or
// projects. It scores 0 everywhere, by rule and without a model call: a recruiter who finds it
// thinks less of him than if there were no page (Ben, 2026-12-23).
import type { LinkedInParts } from "./linkedin";
import type { LinkedInGrade } from "./schema";
import { LINKEDIN_PILLARS, letter } from "./pillars";

export function isBlankProfile(text: string, li: LinkedInParts): boolean {
  // Only a page off LinkedIn itself. A pasted scrap is told to paste the whole page instead.
  if (!/\bcontact info\b/i.test(text) || !/\b[\d,]+\+?\s+(followers|connections?)\b/i.test(text)) return false;
  if (li.own.replace(li.headline ?? "", "").trim() || li.experience.trim()) return false;
  // LinkedIn's own placeholder is proof. Without it, a missed headline plus a school isn't blank.
  const dashes = text.split(/\r?\n/).slice(0, 20).some((l) => /^\s*(--|—|–)\s*$/.test(l));
  return dashes || (!li.headline && !li.education.trim());
}

const STEPS = [
  { name: "Headline", change: "Write a headline.", after: "[Job or school] | [What you do] | [Best result]", lifts: "Hook" },
  { name: "Experience", change: "Add every job, internship and project.", after: "[Title], [Company], [Dates]: [What you did] and [the result, with a number]", lifts: "Proof" },
  { name: "About", change: "Write an About in your own words.", after: "[What you do]. [What you care about]. [What you want next].", lifts: "Story" },
];

export function blankGrade(): LinkedInGrade {
  const fixes: Record<string, string> = {
    findability: "Add a headline, jobs and skills.",
    hook: STEPS[0].change,
    proof: STEPS[1].change,
    credibility: "Add your school and a real photo.",
    story: STEPS[2].change,
  };
  const pillars = Object.fromEntries(LINKEDIN_PILLARS.map((p) => [p.key, { score: 0, why: "Nothing here.", evidence: [], fix: fixes[p.key] ?? STEPS[0].change }]));
  return {
    mode: "linkedin",
    overall: { score: 0, exact: 0, raw: 0, rawExact: 0, grade: letter(0), verdict: "Blank profile. Worse than no profile." },
    ...pillars,
    fit: { score: 0, why: "Nothing to compare.", years: 0, sameFunction: false },
    targetFit: { score: 0, summary: "Nothing to compare.", gaps: STEPS.map((s) => s.change) },
    sections: [...STEPS.map((s) => ({ name: s.name, score: 0, fix: s.change })), { name: "Education", score: 0, fix: "Add your school." }, { name: "Skills", score: 0, fix: "Add your skills." }],
    startHere: STEPS.map((s) => ({ change: s.change, before: "", after: s.after, lifts: s.lifts })),
    cut: [],
    fixes: [],
    rewrites: [],
    roadmap: [],
    headline: { current: "", currentScore: 0, problem: "No headline yet.", options: [], keep: false },
    aboutOpening: { current: "", currentScore: 0, problem: "", after: "", afterScore: 0, keep: false },
    keywords: [],
    keywordMap: [],
    craft: null, // the rule checks would quote LinkedIn's own placeholder text
  } as unknown as LinkedInGrade;
}
