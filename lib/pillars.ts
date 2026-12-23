// One place for each mode's pillars and weights. The route, the results,
// "How it's graded" and the page header all read from here.

import { RANGES } from "./exemplars";

export type Mode = "resume" | "linkedin";

export type PillarDef = {
  key: string;
  name: string;
  weight: number; // share of the overall grade, in %
  short: string; // header legend
  def: string; // one-sentence definition, 150 characters max ("How it's graded" tooltip)
  what: string; // "How it's graded"
};

export const RESUME_PILLARS = [
  { key: "signal", name: "Signal", weight: 22, def: "Signal is concrete proof of results from real work: measurable numbers, wins and outcomes.", short: "Numbers. Wins.", what: "Proof you got results. Numbers, wins, outcomes from real work." },
  { key: "agency", name: "Agency", weight: 17, def: "Agency is undertaking self-started projects and unassigned tasks that nobody else requested or required.", short: "What you started.", what: "Things you started that nobody assigned." },
  { key: "ownership", name: "Ownership", weight: 17, def: "Ownership is being fully responsible for decisions and the outcomes they produce.", short: "What you owned.", what: "Outcomes you answered for. Your call, your result." },
  {
    key: "intelligence",
    name: "Intelligence",
    weight: 14,
    def: "Intelligence is proof of mental sharpness apart from results: academic rigor, honors, selective programs and hard skills.", short: "GPA. Rigor. Skills.",
    what: "Proof you're sharp, separate from results. GPA, honors, selective programs, case comps, hard skills.",
  },
  {
    key: "presentation",
    name: "Presentation",
    weight: 10,
    def: "Presentation is how easily a resume can be scanned: one page, a clear layout and the strongest points placed first.", short: "Scans in 6 seconds.",
    what: "Can a recruiter scan it in 6 seconds. One page, verbs first, best stuff on top.",
  },
] as const satisfies readonly PillarDef[];

export const LINKEDIN_PILLARS = [
  {
    key: "findability",
    name: "Findability",
    weight: 20,
    def: "Findability measures how easily a profile shows up in recruiter searches using targeted words, titles, and skills.", short: "Shows up in search.",
    what: "Would a recruiter searching for your target find you? The words they type, in your headline, About, job titles and skills.",
  },
  {
    key: "hook",
    name: "Hook",
    weight: 22,
    def: "Hook is a profile's headline and opening text that instantly communicates identity, a core achievement, and evidence.", short: "Headline + first 3 lines.",
    what: "Most visitors read your headline and the top of About, then leave. Does that say who you are, one result, one proof?",
  },
  {
    key: "proof",
    name: "Proof",
    weight: 26,
    def: "Proof is evidence that backs up a profile's claims: measurable results, owned projects and concrete outcomes.", short: "Outcomes, not duties.",
    what: "Experience written as results with numbers. Things you started and owned. Projects that back up the claims.",
  },
  {
    key: "credibility",
    name: "Credibility",
    weight: 12,
    def: "Credibility is validation from others: recognized employers and schools, honors, credentials and recommendations.", short: "Others vouch for you.",
    what: "Proof that comes from other people. Named employers and schools, honors, certifications, recommendations.",
  },
  {
    key: "story",
    name: "Story",
    weight: 10,
    def: "Story is how a headline, summary, work history, and skills all point toward a single professional focus.", short: "One clear direction.",
    what: "Headline, About, experience and skills point the same way. About sounds like you.",
  },
] as const satisfies readonly PillarDef[];

export type ResumePillar = (typeof RESUME_PILLARS)[number]["key"];
export type LinkedInPillar = (typeof LINKEDIN_PILLARS)[number]["key"];

export const PILLARS: Record<Mode, readonly PillarDef[]> = { resume: RESUME_PILLARS, linkedin: LINKEDIN_PILLARS };

// The rule checks' share of the grade. LinkedIn leans on the AI's holistic read: its checks
// (numbers per line, headline formula, About length) misjudged strong creative or sparse profiles.
export const CHECKS_WEIGHT = 20;
// LinkedIn: overall points per 100 check points (the CHECK_STEP slope below, inside its cap).
// Resume: up to this share of each pillar is rule-counted (blended in lib/measures.ts).
export const MEASURED_SHARE = 0.4;
// The rule share is zero at MEASURED_NONE_AT work bullets or fewer and full at MEASURED_FULL_AT or more.
export const MEASURED_NONE_AT = 2;
export const MEASURED_FULL_AT = 6;
// Resume with no work bullets: the check score tops out here.
export const NO_BULLETS_CHECK_CAP = 30;
// A pillar the AI says needs no change, scored KEEP_FROM or more, is raised to KEEP_FLOOR.
export const KEEP_FROM = 85;
export const KEEP_FLOOR = 90;
export const LI_CHECKS_WEIGHT = 12.5;
export const checksWeight = (mode: Mode) => (mode === "linkedin" ? LI_CHECKS_WEIGHT : CHECKS_WEIGHT);
// LinkedIn checks move the pillar grade: CHECK_STEP points per check point from CHECK_NEUTRAL
// (a typical profile): up to CHECK_UP for clean checks, down to CHECK_DOWN for weak ones.
export const CHECK_NEUTRAL = 60;
export const CHECK_STEP = LI_CHECKS_WEIGHT / 100;
export const CHECK_UP = 3;
export const CHECK_DOWN = 4;
// Under TENURE_YEARS in the target's function, Proof, Credibility and the grade top out at TENURE_CAP:
// a strong earlier career doesn't prove this job yet. The model ignored this as a rubric line.
export const TENURE_YEARS = 2;
// The current role, or most roles, with no description: Proof (Signal on a resume) tops out here.
export const EMPTY_ROLES_CAP = 88;
export const TENURE_CAP = 87;
// LinkedIn: the longer he has worked, the more he must show for the same grade. The cut grows
// evenly with years since school (or of work) and peaks at STAGE_PEAK_YEARS. Students: none.
// Set so an elite 8-year profile the model rates 95 lands near 90 (Ben, 2026-12-17).
export const STAGE_PEAK_YEARS = 25;
export const STAGE_MAX_CUT = 0.16;
export const stageFactor = (years: number | null | undefined) =>
  1 - STAGE_MAX_CUT * Math.min(Math.max(years ?? 0, 0), STAGE_PEAK_YEARS) / STAGE_PEAK_YEARS;
// LinkedIn: the model's yes/no answers pull a pillar part of the way to a cap, never all of it, and
// years in the function move the ceilings evenly. As hard caps, one flipped answer moved a grade up
// to 19 points (16 of 52 saved profiles by 8+); now 7.9 at most, same average miss vs Grok
// (2026-12-23). Never for students.
// No known employer and no public proof of his own: the page can't vouch for itself.
export const UNPLACED_CAPS = { findability: 88, proof: 88, credibility: 62 } as const;
export const UNPLACED_PULL = 0.5;
// No change he caused in the last 3 years (only the size of things).
export const NO_CHANGE_PROOF_CAP = 74;
export const NO_CHANGE_PULL = 0.7;
export const pullTo = (score: number, cap: number, share: number) => (score > cap ? Math.round(score - share * (score - cap)) : score);
// 6+ years in: the grade tops out at NEW_FUNCTION_BASE + NEW_FUNCTION_PER_YEAR per year in this function.
export const NEW_FUNCTION_YEARS = 6;
export const NEW_FUNCTION_BASE = 54;
export const NEW_FUNCTION_PER_YEAR = 8;
// 1-5 years out: the same idea, lower, in full when Proof is EARLY_PROOF or less and gone at EARLY_PROOF_NONE.
export const EARLY_MAX_OUT = 5;
export const EARLY_BASE = 42;
export const EARLY_PER_YEAR = 8;
export const EARLY_PROOF = 60;
export const EARLY_PROOF_NONE = 75;
export function yearsCeiling(total: number, out: number, fnYears: number | undefined, proof: number) {
  if (fnYears === undefined || out < 1) return total;
  if (out >= NEW_FUNCTION_YEARS) return Math.min(total, NEW_FUNCTION_BASE + NEW_FUNCTION_PER_YEAR * fnYears);
  if (out > EARLY_MAX_OUT) return total;
  const top = EARLY_BASE + EARLY_PER_YEAR * fnYears;
  const share = Math.max(0, Math.min(1, (EARLY_PROOF_NONE - proof) / (EARLY_PROOF_NONE - EARLY_PROOF)));
  return total > top ? total - share * (total - top) : total;
}
// Veterans (15+ years): Proof at STALE_PROOF or less takes the stage cut twice, fading out by
// STALE_PROOF_NONE. A 20+ year elite profile keeps its average less a gentler cut.
export const STALE_PROOF = 68;
export const STALE_PROOF_NONE = 83;
export const STALE_YEARS = 15;
export const staleFactor = (out: number, proof: number) =>
  out < STALE_YEARS ? 1 : 1 - Math.max(0, Math.min(1, (STALE_PROOF_NONE - proof) / (STALE_PROOF_NONE - STALE_PROOF))) * (1 - stageFactor(out));
// Elite in full when the pillars average ELITE_PILLAR, fading to none at ELITE_NONE.
export const ELITE_PILLAR = 96;
export const ELITE_NONE = 88;
export const eliteVet = (total: number, base: number, out: number) => {
  const top = base * (1 - (ELITE_VET_CUT * Math.min(out, 25)) / 25);
  const share = Math.max(0, Math.min(1, (base - ELITE_NONE) / (ELITE_PILLAR - ELITE_NONE)));
  return out >= ELITE_VET_YEARS && top > total ? total + share * (top - total) : total;
};
export const ELITE_VET_YEARS = 20;
export const ELITE_VET_CUT = 0.09;
// Pillars averaging this or more before the cap (the rubric's elite band) skip the tenure cap:
// a profile that already proves elite work isn't held to a B+ for being new to the title.
export const TENURE_ELITE = 92;
export const TENURE_PILLARS = ["proof", "credibility", "signal"] as const;
// The lift shrinks near the top: clean checks can't push a 95 to 98 (pillars past 90 already say
// the profile is strong), but a weak check drag is never softened.
export const checkMove = (craft: number, pillars = 0) => {
  const move = (craft - CHECK_NEUTRAL) * CHECK_STEP;
  if (move < 0) return Math.max(-CHECK_DOWN, move);
  return Math.min(CHECK_UP, move) * Math.max(0, Math.min(1, (100 - pillars) / 10));
};
// LinkedIn About: read as a person's own words, not as a resume. Each trait 0-100 by its own AI
// pass that sees only the About (lib/prompts.ts ABOUT); the average is the About score. It earns the
// About check's points and is ABOUT_SHARE of Story.
export const ABOUT_TRAITS = [
  { key: "humanity", name: "Humanity", what: "Sounds like a person talking." },
  { key: "purpose", name: "Purpose", what: "Says what drives you and where you're headed." },
  { key: "readability", name: "Readability", what: "Plain words, short sentences, easy to scan." },
  { key: "conciseness", name: "Conciseness", what: "Every sentence earns its place." },
  { key: "logic", name: "Logic", what: "It adds up. No contradictions." },
] as const;
export type AboutTrait = (typeof ABOUT_TRAITS)[number]["key"];
export const ABOUT_SHARE = 0.4;
// The average, held near the weakest trait, so one serious fault can't hide behind four good ones.
const WORST_ROOM = 20;
export const aboutScore = (a: Record<AboutTrait, { score: number }>) => {
  const s = ABOUT_TRAITS.map((t) => a[t.key].score);
  return Math.min(Math.round(s.reduce((x, y) => x + y, 0) / s.length), Math.min(...s) + WORST_ROOM);
};
// LinkedIn: share of Findability that is search-term coverage on his profile.
export const SKILLS_SHARE = 0.1;


// Profile signals the server reads off the copied page (lib/linkedin.ts: detectSignals).
// Not found = not counted either way. Photo and banner are separate checks, judged from images.
export const SIGNALS = [
  { key: "featured", label: "Featured", points: 6, bonus: true, what: "Something pinned in Featured. Bonus only: none costs nothing.", tip: "Nothing pinned. Pin one thing a stranger can judge in 60 seconds." },
  { key: "recommendation", label: "Recommendations", points: 5, minYears: 3, bonus: true, what: "At least one recommendation received. Bonus only: none costs nothing. Not scored under 3 years out of school.", tip: "None yet. Ask a manager, name the project, offer a draft." },
  { key: "connections", label: "Connections", points: 3, what: "500+ connections.", tip: "Under 500. Connect with everyone you've worked with." },
  { key: "posted", label: "Recent posts", points: 5, bonus: true, what: "Posted or shared in the last 30 days. Bonus only: none costs nothing.", tip: "Nothing in 30 days. Post about one thing you built." },
  { key: "openToWork", label: "Open to Work", points: 5, what: "The Open to Work frame or card is on. Costs points.", tip: "The green frame reads as desperate. Turn it off.", negative: true },
] as const;

// Every rule check, what it looks at, and its points. checks.ts scores with these
// numbers and "How it's graded" shows them, so the two can't drift apart.
export type CheckDef = { label: string; what: string; points: number; penalty?: boolean };

export const RESUME_CHECKS: CheckDef[] = [
  { label: "Action verbs", what: "Work bullets (Experience, Leadership, Projects) that open with a strong verb. Education and Skills lines are facts and aren't checked.", points: 20 },
  { label: "Numbers", what: "Work bullets with a number: %, $, a count.", points: 20 },
  { label: "Weak phrases", what: "“Responsible for”, “helped”, “assisted” and the like.", points: 15 },
  { label: "Buzzwords", what: "“Hardworking”, “team player”, “passionate” and the like.", points: 10 },
  { label: "Length", what: `One page, ${RANGES.words.good[0]} to ${RANGES.words.good[1]} words, the range of real model resumes.`, points: 10 },
  {
    label: "Space use",
    what: "PDF only. One column, little blank space: under 1 inch empty at the bottom, margins 1 inch or less, no big gaps between sections.",
    points: 10,
  },
  {
    label: "Structure",
    what: `Laid out like real model resumes: Education placed for your stage, Experience present, roles newest first, dates on every role, ${RANGES.bulletsPerRole.good[0]} to ${RANGES.bulletsPerRole.good[1]} bullets per role.`,
    points: 15,
  },
  { label: "Contact", what: "Email, phone and LinkedIn URL.", points: 5 },
  { label: "Bullet length", what: `Work bullets average ${RANGES.bulletWords.good[0]} to ${RANGES.bulletWords.good[1]} words, like real model resumes.`, points: 5 },
  { label: "First person", what: "Any I, me or my. Costs points.", points: 3, penalty: true },
];

export const LINKEDIN_CHECKS: CheckDef[] = [
  { label: "Headline", what: "Not generic (“Student at”), 60 to 220 characters, a role recruiters search, one proof.", points: 15 },
  { label: "About", what: "AI rates it as writing, not as a resume: humanity, purpose, readability, conciseness, logic, averaged. It starts high and drops only for real faults. Wins and numbers are never required.", points: 22 },
  { label: "Numbers", what: "Experience lines with a number: %, $, a count.", points: 12 },
  { label: "Weak phrases", what: "“Responsible for”, “helped”, “assisted” and the like.", points: 8 },
  { label: "Buzzwords", what: "“Passionate”, “guru”, “aspiring” and the like.", points: 8 },
  { label: "Skills", what: "Skills listed, mostly tools and methods, not soft skills.", points: 5 },
  { label: "Custom URL", what: "linkedin.com/in/yourname, without LinkedIn's random digits.", points: 2 },
  // Judged by AI from the images (bookmarklet or screenshot). Left out when there are no images.
  { label: "Photo", what: "AI rates professionalism (dressed for your field, composed expression, a work-appropriate setting) and convention (a standard headshot: face clear and filling most of the frame, good light, plain background). Never looks. LinkedIn reports profiles with a photo get 21× more views.", points: 8 },
  { label: "Banner", what: "AI looks at it: a custom banner (not LinkedIn's default), relevant to your target, not cluttered.", points: 3 },
  ...SIGNALS.map((s) => ({ label: s.label, what: s.what, points: s.points, penalty: "negative" in s && s.negative })),
];

export const CHECKS: Record<Mode, CheckDef[]> = { resume: RESUME_CHECKS, linkedin: LINKEDIN_CHECKS };

// Points for a check by label. Throws on a typo so scoring can't silently use 0.
export function pts(mode: Mode, label: string) {
  const c = CHECKS[mode].find((x) => x.label === label);
  if (!c) throw new Error(`No check named ${label}`);
  return c.points;
}

// A check's share of the overall grade, in %, when every check applies.
export function checkShare(mode: Mode, c: CheckDef) {
  const total = CHECKS[mode].filter((x) => !x.penalty).reduce((s, x) => s + x.points, 0);
  return (c.points / total) * checksWeight(mode);
}

export type SignalKey = (typeof SIGNALS)[number]["key"];
export type Signals = Partial<Record<SignalKey, boolean>>;

// A pillar off a grade by key. Lives here (not in schema.ts) so the browser never loads zod.
type PillarScore = { score: number; why: string; evidence: string[]; fix: string };
export function pillarOf(g: object, key: string): PillarScore {
  return (g as Record<string, PillarScore>)[key];
}

// When a line is good enough. The model rates each line and each suggestion 0-10 against
// the written bar (lib/prompts.ts BAR). The server keeps a line rated KEEP_AT or more and
// only shows a suggestion that beats the current one by MIN_GAIN or more.
export const KEEP_AT = 8;
export const MIN_GAIN = 2;
// An A is an A: at this overall score the grader stops polishing wording and only
// points at real problems and the bigger next goal.
export const A_GRADE = 90;

// Letter for an overall score. Each ten splits 0-3.99 minus, 4-6.99 plain, 7-9.99 plus:
// 90-93.99 A-, 94-96.99 A, 97-100 A+. Below 60 the letters keep going, 10 points each:
// F 50s, G 40s, H 30s, I 20s, J 10s, K under 10.
export function letter(score: number) {
  const s = Math.max(0, Math.min(100, score));
  if (s >= 97) return "A+";
  const tens = Math.min(9, Math.floor(s / 10));
  const base = tens >= 6 ? "DCBA"[tens - 6] : "KJIHGF"[tens];
  const ones = s - tens * 10;
  return base + (ones >= 7 ? "+" : ones >= 4 ? "" : "-");
}

// Target fit scales the whole grade: a strong profile aimed at the wrong job is a weak
// application. Full credit at FIT_FULL+, FIT_STEP% off per point below, never under FIT_FLOOR.
export const FIT_FULL = 80;
export const FIT_STEP = 0.3125;
export const FIT_FLOOR = 0.75;
// The right function in another industry is still the right function: industry alone never takes
// fit under this, whether he picked one job or is undecided.
export const FIT_SAME_FUNCTION = 75;
export const steadyFit = (score: number, sameFunction?: boolean) => (sameFunction ? Math.max(FIT_SAME_FUNCTION, score) : score);
export function fitFactor(fit: number) {
  return Math.max(FIT_FLOOR, Math.min(1, 1 - ((FIT_FULL - fit) * FIT_STEP) / 100));
}
// Resume: little time in the target's function costs up to TRACK_CUT, evenly gone by TRACK_YEARS.
// Strong proof of ability (Intelligence) softens it: none at TRACK_ABLE or more, full 20 points under.
// A widely known employer in the function: a fifth less. It used to cancel the whole cut, so one
// yes/no from the model moved a grade 11-19 points between runs; now no single answer moves it more
// than about 5 (26 saved resumes, same average miss vs Grok; 2026-12-23). Without the cut, one polished internship read as an 81 (blind Grok raters: 52; 2026-12-22).
export const TRACK_CUT = 0.25;
export const TRACK_YEARS = 3;
export const TRACK_KNOWN = 0.8;
export const TRACK_ABLE = 90;
export const TRACK_ABLE_SPAN = 20;
const unit = (x: number) => Math.max(0, Math.min(1, x));
export const trackFactor = (years: number | undefined, intelligence: number | undefined, knownEmployer?: boolean) =>
  years === undefined || intelligence === undefined ? 1 : 1 - TRACK_CUT * (knownEmployer ? TRACK_KNOWN : 1) * unit(1 - years / TRACK_YEARS) * unit((TRACK_ABLE - intelligence) / TRACK_ABLE_SPAN);
export function fitScore(raw: number, fit: number) {
  return Math.round(raw * fitFactor(fit));
}

// A re-aim brings a new fit: rescale the grade from its unscaled score (server and browser).
type Scaled = { overall: { score: number; grade: string; raw?: number; rawExact?: number; exact?: number } };
export function withFit<G extends Scaled & { intelligence?: { score: number } }, T extends { fit?: { score: number; years?: number; knownEmployer?: boolean } }>(g: G, t: T): G {
  // "Backup grader" shows while the pillars or the current fit came from the backup model.
  const flags = g as { backup?: boolean; pillarsBackup?: boolean };
  const pillarsBackup = flags.pillarsBackup ?? Boolean(flags.backup);
  const merged = { ...g, ...t, pillarsBackup, backup: pillarsBackup || Boolean((t as { backup?: boolean }).backup) } as G;
  if (!t.fit) return merged;
  const raw = g.overall.raw ?? g.overall.score;
  // Same chain as the server: one exact number gives the decimal, the score and the letter.
  const total = g.overall.rawExact ?? raw;
  // A city never moves the grade: it only sets who the benchmark peer is.
  const exactFull = Math.max(0, Math.min(100, total * trackFactor(t.fit.years, g.intelligence?.score, t.fit.knownEmployer) * fitFactor(t.fit.score)));
  const score = Math.round(exactFull);
  const exact = Math.round(exactFull * 10) / 10;
  const { location: _old, ...overall } = g.overall as typeof g.overall & { location?: unknown };
  void _old;
  return { ...merged, overall: { ...overall, raw, score, grade: letter(score), exact } };
}

// Rule checks whose verdict is a judgment on text, not a count. The model may dispute one
// with a quote from the profile; an accepted dispute stops scoring that check.
export const DISPUTABLE = ["Custom URL", "Headline", "Buzzwords", "Weak phrases", "Action verbs", "Numbers", "Bullet length", "Structure"] as const;
