import { z } from "zod";
import { ABOUT_TRAITS, LINKEDIN_PILLARS, RESUME_PILLARS, type AboutTrait, type LinkedInPillar, type Mode, type ResumePillar } from "./pillars";
import type { KeywordHit } from "./linkedin";

export type { Mode } from "./pillars";
export { pillarOf } from "./pillars";

// Every string has a hard word budget. Short is the voice.
const pillar = z.object({
  score: z.number().min(0).max(100),
  why: z.string().describe("Max 25 words. What works (keep it) and what's missing, naming specific lines or sections. Fragments OK."),
  evidence: z.array(z.string()).describe("Up to 2 exact short quotes from the profile. Empty if none."),
  fix: z
    .string()
    .describe("Max 30 words. The one change that raises this score most. Quote the line and give the new wording, or name the exact thing to add and where. \"Keep.\" only when score is 90 or higher; under 90 there is always a concrete change."),
});

// Ratings are 0-10 against the BAR in the prompt. The server keeps lines rated 8+ and drops
// suggestions that don't clearly beat the original (lib/pillars.ts KEEP_AT, MIN_GAIN).
const rating = (what: string) => z.number().min(0).max(10).describe(`0-10 against the BAR: ${what}. 8+ means it clears the bar.`);

export const rewrite = z.object({
  before: z.string().describe("Exact line from the profile."),
  beforeScore: rating("the current line"),
  problem: z.string().describe("Max 15 words. The specific flaw in this exact line. e.g. 'Duty, no result. Who did you call, how many, what closed?'"),
  after: z
    .string()
    .describe("Rewritten bullet, max 25 words: verb + what + scale + result. [Brackets] for numbers he must fill in."),
  afterScore: rating("the rewrite"),
});

export const roadmapItem = z.object({
  action: z.string().describe("Max 10 words, one line. A specific thing to go do or build, with a count or name."),
  how: z.string().describe("Max 20 words. Concrete steps: counts, tools, who, what to ship."),
  timeframe: z.string().describe("Max 3 words. e.g. 'This weekend', '2 weeks'."),
  proves: z.string().describe("Max 6 words. What it proves to the target employer."),
});

export const targetSchema = z.object({
  targetFit: z.object({
    score: z.number().min(0).max(100),
    summary: z.string().describe("Max 20 words. Where he stands for this target."),
    gaps: z.array(z.string()).describe("0 to 5 missing proofs for this target, max 12 words each: the gap + how to close it."),
  }),
  rewrites: z.array(rewrite).describe("Only lines below the BAR (rated under 8), up to 8, weakest first. Empty when every line clears it."),
  roadmap: z.array(roadmapItem).min(4).describe("Exactly 4 actions, biggest impact first, mix of this week and this month."),
  // Always one bigger goal, even for an A: what the very best candidates for this target have done.
  stretch: roadmapItem.describe("One bigger next goal: something the top 1% of candidates for this target have done and he hasn't yet. Hard but real at his stage, 1 to 6 months, with concrete steps."),
});

// LinkedIn-only: the two strings most people ever read, and the search words.
const headlineFix = z.object({
  current: z.string().describe("His current headline, copied exactly. Empty string if the text has none."),
  currentScore: rating("his current headline"),
  problem: z.string().describe("Max 15 words. What is wrong with it for this target. If it clears the BAR, why it works."),
  options: z
    .array(z.object({ text: z.string(), score: rating("this option") }))
    .describe("0 to 3 rewritten headlines, each max 220 characters, each clearly better than his. Empty when his clears the BAR. Target role or function in the first 60 characters. Use | or · between parts. Real employers, schools and numbers only; [brackets] for numbers he must fill."),
  // Set by the server: his headline clears the bar, so there are no options.
  keep: z.boolean().optional().describe("Leave empty."),
});
const aboutFix = z.object({
  current: z.string().describe("The first ~265 characters of his About, copied exactly. Empty string if there is no About."),
  currentScore: rating("his current About opening"),
  problem: z.string().describe("Max 15 words. Why a scanner stops or leaves here. If it clears the BAR, why it works."),
  after: z
    .string()
    .describe("A new opening, max 265 characters, first person, the way he would say it out loud: what he cares about or why he does this work, in plain words, from facts on his profile. Not a resume line: no list of wins, no numbers he did not put in his About, no brackets. Empty when his clears the BAR."),
  afterScore: rating("the new opening (0 if empty)"),
  keep: z.boolean().optional().describe("Leave empty."),
});
const keywords = z
  .array(z.string())
  .min(6)
  .describe("8 to 12 skills a recruiter would search for this target: tools, software, methods, certifications. No job titles, functions or industries. 1 to 3 words each, most important first.");

// A skill he shows without naming it: "Arcadia air-pollution research" proves Data Analytics,
// "Built a DCF" proves Financial Modeling. The server checks the quote is really his.
const skillProof = z
  .array(z.object({ term: z.string().describe("One of the keywords, exactly."), quote: z.string().describe("Exact words copied from his work lines that show he has done this skill.") }))
  .optional()
  .describe("For each keyword his work clearly shows but doesn't name word for word, the exact quote that proves it. Only real evidence; skip any keyword he doesn't show.");
// Its own steady pass after the plan: every keyword the profile doesn't name gets a yes/no with a quote.
export const proofSchema = z.object({
  skillProof: z
    .array(z.object({ term: z.string().describe("One of the listed skills, exactly."), quote: z.string().describe("Exact words copied from one line of his profile (a work line, job title, project or coursework) that show he has done this skill.") }))
    .describe("One entry per listed skill his profile clearly shows. Skip only skills nothing on the profile shows."),
});
export const linkedinTargetSchema = targetSchema.extend({ headline: headlineFix, keywords, skillProof });
export const resumeTargetSchema = targetSchema.extend({ keywords, skillProof });

function pillarsShape<K extends string>(keys: readonly { key: K }[]) {
  return Object.fromEntries(keys.map((p) => [p.key, pillar])) as Record<K, typeof pillar>;
}

const gradeBase = z.object({
  overall: z.object({
    score: z.number().min(0).max(100),
    grade: z.string().describe("Letter grade. The server recomputes score and grade."),
    verdict: z.string().describe("Max 10 words. What a recruiter thinks in 6 seconds."),
  }),
  sections: z
    .array(
      z.object({
        name: z.string().describe("One or two words."),
        gain: z
          .number()
          .int()
          .min(0)
          .max(40)
          .describe(
            "Points (out of 100) this section would gain if the fix were made. Exact whole number, not a multiple of 5. 0 only if every line already matches the model resumes; almost every section, even a strong one, has one 1-3 point tweak. 1-3 = a small tweak to one line (add a tool, number or result to one bullet). 4-8 = several lines need work, or one strong line is missing. 9-20 = missing something a recruiter expects for this target. 21-40 = the section hurts him.",
          ),
        score: z.number().min(0).max(100).describe("Leave 0. The server sets it from gain."),
        fix: z.string().describe("Max 30 words. The exact change for this section with the new text or the thing to add. Name lines. \"Keep.\" only when gain is 0."),
      })
    )
    .describe("One entry per section on the profile, max 6."),
  cut: z
    .array(z.object({ text: z.string().describe("Exact line or phrase to delete."), reason: z.string().describe("Max 8 words.") }))
    .describe("Up to 6 things to delete: filler, buzzwords, irrelevant jobs, objective statements, weak skills. Never an entry's description or an Education, Skills or Honors line (rewrite those instead), never posts or Activity, never a short interests line, never personal details that answer a question asking for them. Empty if nothing hurts him."),
  fixes: z
    .array(
      z.object({
        check: z.string().describe("Exact label of a rule check from RULE CHECKS that is not good."),
        before: z.string().describe("The exact flagged line from the profile this fix rewrites. Empty string when the fix is an action, not a line."),
        after: z
          .string()
          .describe("Max 35 words. The replacement text, ready to paste, or the exact action (what, who, how many, where). [Brackets] for numbers he must fill."),
      })
    )
    .describe("One fix for every rule check marked bad or ok, in the order listed."),
  startHere: z
    .array(
      z.object({
        change: z.string().describe("Max 12 words. The change, as an instruction."),
        before: z.string().describe("The exact current line it replaces. Empty string if it adds something new."),
        after: z.string().describe("Max 40 words. The new text ready to paste, or the exact action with specifics."),
        lifts: z.string().describe("Max 3 words. The pillar or check it raises."),
      })
    )
    .describe("Up to 3 changes that would raise the grade most, biggest first. Leave out anything that already clears the BAR. Empty if nothing would move the grade."),
  disputes: z
    .array(
      z.object({
        check: z.string().describe("Exact label of a rule check you think judged wrong."),
        quote: z.string().describe("The exact text from the profile that shows it is fine."),
        reason: z.string().describe("Max 15 words. Why the rule got it wrong."),
      })
    )
    .describe("Rule checks that misjudged his profile (e.g. a URL flagged as random that he chose). Only checks listed as disputable. Usually empty."),
  ...targetSchema.shape,
  benchmark: z.object({
    score: z
      .number()
      .min(0)
      .max(100)
      .describe("What a TOP-10% peer (same stage, major, school and experience level, same target) scores on the same absolute scale as the grade. Not this person's score."),
    has: z
      .array(z.string())
      .describe('Exactly 3 specific things that top-10% peer has already done by this point and this profile lacks, max 8 words each, as plain goals (e.g. "A summer finance internship"). Demanding but realistic for the stage. No put-downs.'),
    // Filled by the server from the profile's own text, never by the model.
    stage: z.string().optional().describe("Leave empty."),
    major: z.string().optional().describe("Leave empty."),
    school: z.string().optional().describe("Leave empty."),
    experience: z.string().optional().describe("Leave empty."),
    missing: z.array(z.string()).optional().describe("Leave empty."),
    location: z.string().optional().describe("Leave empty."),
    marketWhy: z.string().optional().describe("Leave empty."),
    source: z.object({ text: z.string(), source: z.string(), n: z.string(), url: z.string() }).optional().describe("Leave empty."),
  }),
});

export const gradeSchema = gradeBase.extend(pillarsShape(RESUME_PILLARS)).extend({ keywords: keywords.optional(), skillProof });
export const linkedinGradeSchema = gradeBase
  .extend(pillarsShape(LINKEDIN_PILLARS))
  .extend({ headline: headlineFix, aboutOpening: aboutFix, keywords, skillProof });

// A full grade is written in two halves at once, then merged into the shapes above:
// "scores" (judgment and fixes) and "plan" (what to rewrite and do next for the target).
// Half the output each, so each answer comes back about twice as fast.
const scoresBase = gradeBase.omit({ targetFit: true, rewrites: true, roadmap: true, stretch: true, benchmark: true });
// The benchmark is its own pass, so the stage it reads can't move the grade.
const benchmarkPart = gradeBase.pick({ benchmark: true });
const resumeScores = scoresBase.extend(pillarsShape(RESUME_PILLARS));
// Yes/no facts the server turns into caps (lib/pillars.ts): the model judged numeric caps loosely
// in the rubric, but answers a plain question steadily.
const proofFlags = {
  knownEmployer: z.boolean().describe("True only if you already know his current employer's name as a national or global firm. False for regional or middle-market firms, a school district, a self-named company, or any name you are not sure of. Dollar figures, headcount and user counts don't count. A known school doesn't count."),
  ownPublicProof: z.boolean().describe("True only if he founded a product with 10,000+ users, has a named national or major award, or has a public audience of 100,000+ that is his, not his employer's."),
  causedChange: z.boolean().describe("True only if a role in his last 3 years states a change he caused: from A to B, or a verb of change with a number (grew, cut, raised, shipped, increased, decreased by X). False if every figure is the size of a deal, budget, book, team, audience or footprint, or if there is no figure."),
  newToFunction: z.boolean().describe("True if his earliest job title in the TARGET's function started less than 18 months before today. A fellowship, bootcamp or his prior career doesn't count as that function."),
};
const linkedinScores = scoresBase.extend(pillarsShape(LINKEDIN_PILLARS)).extend(proofFlags);
// One fix per pillar from the plan pass. The scores pass sometimes leaves a pillar under 90 with
// no fix; the server uses these then, so every pillar under 90 has its own change.
function pillarFixes<K extends string>(keys: readonly { key: K }[]) {
  const fix = z.string().describe("Max 30 words. The one change that raises this pillar most for his target: quote his line and give the new wording, or name the exact thing to add and where. Never empty, never \"Keep\".");
  return { pillarFixes: z.object(Object.fromEntries(keys.map((p) => [p.key, fix])) as Record<K, typeof fix>).describe("One fix per pillar.") };
}
const linkedinPlan = linkedinTargetSchema.extend({ aboutOpening: aboutFix }).extend(pillarFixes(LINKEDIN_PILLARS));
const resumePlan = resumeTargetSchema.extend(pillarFixes(RESUME_PILLARS));

// Target fit, its own steady pass: how squarely the profile is aimed at this job. It scales
// the overall grade (lib/pillars.ts fitFactor). Fit only, never quality.
export const fitSchema = z.object({
  fit: z.object({
    score: z.number().int().min(0).max(100).describe("0-100 against the FIT RUBRIC. Fit to this target only, not quality."),
    why: z.string().describe("Max 12 words. Why this fit."),
    years: z
      .number()
      .min(0)
      .max(60)
      .describe("Years he has worked in the target's function itself: full-time roles doing this job. Internships, fellowships and student roles count for their actual months (a 3-month internship is 0.25). Other functions count 0, however related."),
    sameFunction: z.boolean().describe("True when his current or latest full-time work is the target job's own function, in any industry, leading a team that does it included (a SaaS account executive for a healthcare Sales job, a tech recruiter for HR at a bank). False for a related or adjacent function, or when only internships or coursework touch it."),
  }),
});
// Resume only: a widely known firm on his record in this function vouches for a short track (trackFactor).
export const resumeFitSchema = z.object({
  fit: fitSchema.shape.fit.extend({
    knownEmployer: z.boolean().describe("True only if a role in the target's function, internships included, was at a widely known national or global firm. False for regional, unknown or self-named companies, schools, clubs and projects."),
  }),
});
export type Fit = z.infer<typeof fitSchema>["fit"] & { knownEmployer?: boolean };

// The About on its own terms (lib/pillars.ts ABOUT_TRAITS), in its own steady pass.
const trait = z.object({
  score: z.number().int().min(0).max(100).describe("0-100 against the ABOUT RUBRIC for this trait only."),
  fix: z.string().describe("Max 18 words. The one edit that raises this trait: quote his words and say what to do. Never add a win, a number or a metric. Empty when the score is 80 or more."),
});
export const aboutSchema = z.object({
  about: z.object(Object.fromEntries(ABOUT_TRAITS.map((t) => [t.key, trait])) as Record<AboutTrait, typeof trait>),
  aiPercent: z.number().int().min(0).max(100).describe("0-100: how much of his About reads as AI-written, as a share of the text. See the anchors."),
  aiPhrases: z.array(z.string()).describe("Up to 5 exact phrases from his About (2 to 10 words each) that read as AI-written or templated. Empty when it reads like a person."),
});
export type About = z.infer<typeof aboutSchema>["about"];

export type Part = "scores" | "plan" | "benchmark" | "visuals" | "fit" | "proof" | "about";

export function partsFor(mode: Mode, focus: "full" | "target"): { part: Part; schema: z.ZodType }[] {
  // A new target or location also gets a new benchmark.
  if (focus === "target")
    return [
      { part: "plan", schema: mode === "linkedin" ? linkedinTargetSchema : resumeTargetSchema },
      { part: "benchmark", schema: benchmarkPart },
      { part: "fit", schema: mode === "resume" ? resumeFitSchema : fitSchema },
    ];
  return [
    { part: "scores", schema: mode === "linkedin" ? linkedinScores : resumeScores },
    { part: "plan", schema: mode === "linkedin" ? linkedinPlan : resumePlan },
    { part: "benchmark", schema: benchmarkPart },
    { part: "fit", schema: mode === "resume" ? resumeFitSchema : fitSchema },
  ];
}

export type Check = {
  label: string;
  value: string;
  status: "good" | "ok" | "bad";
  tip: string;
  examples?: string[];
  gain?: number; // overall points this check could still add
  fix?: { before: string; after: string }; // the model's specific change for this check
  sameAs?: string; // fixed by the same change as this other check
  info?: boolean; // shown, but not scored (e.g. needs a PDF)
};
export type CraftReport = { score: number; checks: Check[]; pages: number | null; weakBullets: number };

// Photo and banner, rated by the visuals pass. score 0-100; absent means none on the profile.
const visual = z.object({
  present: z.boolean().describe("Is there one at all? A blank silhouette or LinkedIn's default gray/blue banner counts as not present."),
  score: z.number().min(0).max(100).describe("0-100 against an extremely strong, realistic profile for this target. 0 when not present."),
  verdict: z.string().describe("Max 8 words. What it is now, plainly (e.g. \"Clear headshot, face a bit small\")."),
  fix: z.string().describe("One specific change that would raise it, max 22 words. Empty if it's already excellent."),
});
export const visualsSchema = z.object({
  visuals: z.object({ photo: visual.nullable().describe("null if no photo image was given."), banner: visual.nullable().describe("null if no banner image was given.") }),
});
export type Visuals = z.infer<typeof visualsSchema>["visuals"];
export type Pillar = z.infer<typeof pillar>;
// measured: each pillar's rule-counted half and the AI's own score, before they were blended.
// fit: the fit pass. overall.raw: the grade before fit scaled it.
// backup: the lead model was out of free quota, so the backup model graded it. Shown, never saved.
type Server = { backup?: boolean; craft: CraftReport | null; measured?: Record<string, { score: number; basis: string; ai: number }>; fit?: Fit; overall: { raw?: number; rawExact?: number; exact?: number } };
type LinkedInServer = { keywordMap: KeywordHit[]; about?: About; aiPhrases?: string[]; aiPercent?: number };
// What the API returns: the model's grade plus server-computed fields.
export type ResumeGrade = z.infer<typeof gradeSchema> & Server & Partial<LinkedInServer> & { mode: "resume" };
export type LinkedInGrade = z.infer<typeof linkedinGradeSchema> & Server & LinkedInServer & { mode: "linkedin" };
export type Grade = ResumeGrade | LinkedInGrade;
export type TargetGrade = z.infer<typeof targetSchema> & Partial<z.infer<typeof linkedinTargetSchema> & LinkedInServer> & Partial<z.infer<typeof benchmarkPart>> & { fit?: Fit; backup?: boolean };
export type PillarKey = ResumePillar | LinkedInPillar;

export const requestSchema = z
  .object({
    mode: z.enum(["resume", "linkedin"]),
    focus: z.enum(["full", "target"]).default("full"),
    target: z.string().trim().min(2).max(200),
    // Optional. Only the benchmark reads it: a more competitive market raises the peer bar.
    location: z.string().trim().max(80).optional(),
    industry: z.string().max(40).optional(), // lib/targets.ts id or his typed industry
    job: z.string().max(80).optional(), // the picked job, for its BLS occupation codes
    niche: z.string().max(80).optional(), // lib/niches.ts: the niche bar in the grading prompts
    text: z.string().max(60000).optional(),
    pdfBase64: z.string().max(4_200_000).optional(),
    force: z.boolean().optional(), // "Grade anyway": skip the is-this-a-profile check
    // LinkedIn photo and banner: addresses from the bookmarklet ("none" = it saw there isn't one),
    // or a screenshot of the top of the profile.
    images: z.object({ photo: z.string().max(2000).optional(), banner: z.string().max(2000).optional() }).optional(),
    screenshotBase64: z.string().max(3_000_000).optional(),
  })
  .refine((r) => (r.text && r.text.trim().length > 40) || r.pdfBase64, {
    message: "Paste a few lines or upload a PDF.",
  });

export type GradeRequest = z.input<typeof requestSchema>;
