// One place for each mode's pillars and weights. The route, the results,
// "How it's graded" and the page header all read from here.

export type Mode = "resume" | "linkedin";

export type PillarDef = {
  key: string;
  name: string;
  weight: number; // share of the overall grade, in %
  short: string; // header legend
  what: string; // "How it's graded"
};

export const RESUME_PILLARS = [
  { key: "signal", name: "Signal", weight: 22, short: "Numbers. Wins.", what: "Proof you got results. Numbers, wins, outcomes from real work." },
  { key: "agency", name: "Agency", weight: 17, short: "What you started.", what: "Things you started that nobody assigned." },
  { key: "ownership", name: "Ownership", weight: 17, short: "What you owned.", what: "Outcomes you answered for. Your call, your result." },
  {
    key: "intelligence",
    name: "Intelligence",
    weight: 14,
    short: "GPA. Rigor. Skills.",
    what: "Proof you're sharp, separate from results. GPA, honors, selective programs, case comps, hard skills.",
  },
  {
    key: "presentation",
    name: "Presentation",
    weight: 10,
    short: "Scans in 6 seconds.",
    what: "Can a recruiter scan it in 6 seconds. One page, verbs first, best stuff on top.",
  },
] as const satisfies readonly PillarDef[];

export const LINKEDIN_PILLARS = [
  {
    key: "findability",
    name: "Findability",
    weight: 20,
    short: "Shows up in search.",
    what: "Would a recruiter searching for your target find you? The words they type, in your headline, About, job titles and skills.",
  },
  {
    key: "hook",
    name: "Hook",
    weight: 20,
    short: "Headline + first 3 lines.",
    what: "Most visitors read your headline and the top of About, then leave. Does that say who you are, one result, one proof?",
  },
  {
    key: "proof",
    name: "Proof",
    weight: 22,
    short: "Outcomes, not duties.",
    what: "Experience written as results with numbers. Things you started and owned. Projects that back up the claims.",
  },
  {
    key: "credibility",
    name: "Credibility",
    weight: 10,
    short: "Others vouch for you.",
    what: "Proof that comes from other people. Named employers and schools, honors, certifications, recommendations.",
  },
  {
    key: "story",
    name: "Story",
    weight: 8,
    short: "One clear direction.",
    what: "Headline, About, experience and skills point the same way. About sounds like you and says what you want next.",
  },
] as const satisfies readonly PillarDef[];

export type ResumePillar = (typeof RESUME_PILLARS)[number]["key"];
export type LinkedInPillar = (typeof LINKEDIN_PILLARS)[number]["key"];

export const PILLARS: Record<Mode, readonly PillarDef[]> = { resume: RESUME_PILLARS, linkedin: LINKEDIN_PILLARS };

// The rule checks' share of the grade. Same for both modes.
export const CHECKS_WEIGHT = 20;

export const CHECKS_WHAT: Record<Mode, string> = {
  resume:
    "Counted by rules, not AI. Action verbs, numbers per bullet, weak phrases, buzzwords, length, sections, contact. Same resume, same count, every time.",
  linkedin:
    "Counted by rules, not AI. Headline, the top of About, first-person voice, a call to action, numbers in experience, skills, custom URL, plus the yes/no boxes: photo, banner, Featured, recommendations, 500+ connections, recent posts. Open to Work counts against you.",
};

// Yes/no facts the pasted text and the PDF export never show.
export const EXTRAS = [
  { key: "photo", label: "Profile photo", points: 8, tip: "Profiles with a photo get far more views." },
  { key: "banner", label: "Custom banner", points: 3, tip: "Default blue banner. Free space to say what you do." },
  { key: "featured", label: "Something in Featured", points: 6, tip: "Pin one thing a stranger can judge in 60 seconds." },
  { key: "recommendation", label: "1+ recommendation", points: 5, tip: "The only text on the page someone else wrote." },
  { key: "connections", label: "500+ connections", points: 3, tip: "Bigger network, more search results you show up in." },
  { key: "posted", label: "Posted in last 30 days", points: 5, tip: "Recent activity puts you in front of recruiters." },
  { key: "openToWork", label: "Open to Work banner", points: 5, tip: "The green frame reads as desperate. Turn it off.", negative: true },
] as const;

export type ExtraKey = (typeof EXTRAS)[number]["key"];
export type Extras = Partial<Record<ExtraKey, boolean>>;

// A pillar off a grade by key. Lives here (not in schema.ts) so the browser never loads zod.
type PillarScore = { score: number; why: string; evidence: string[]; fix: string };
export function pillarOf(g: object, key: string): PillarScore {
  return (g as Record<string, PillarScore>)[key];
}
