import { z } from "zod";

const pillar = z.object({
  score: z.number().min(0).max(100),
  why: z.string().describe("One or two blunt sentences on why this score."),
  evidence: z
    .array(z.string())
    .describe("Short exact quotes from the profile that drove the score. Empty if none."),
});

export const rewrite = z.object({
  before: z.string().describe("Exact line from the profile."),
  after: z
    .string()
    .describe(
      "Rewritten line: strong verb, ownership, a concrete number. Use [brackets] for numbers he must fill in rather than inventing facts."
    ),
  why: z.string().describe("Which pillar this improves and how, in one sentence."),
});

export const roadmapItem = z.object({
  action: z.string().describe("A specific thing to go do or build, not vague advice."),
  timeframe: z.string().describe("e.g. 'This weekend', '2 weeks', '30 days'."),
  proves: z.string().describe("What a hiring manager in the target field will read from it."),
});

export const targetSchema = z.object({
  targetFit: z.object({
    score: z.number().min(0).max(100).describe("How ready this profile is for the stated target."),
    summary: z.string().describe("Two or three sentences: where he stands for this target."),
    gaps: z.array(z.string()).describe("3-5 specific missing proofs for this target."),
  }),
  rewrites: z.array(rewrite).describe("4-6 line rewrites aimed at the target."),
  roadmap: z.array(roadmapItem).describe("4-6 concrete actions, ordered by impact."),
});

export const gradeSchema = z.object({
  overall: z.object({
    score: z.number().min(0).max(100),
    grade: z.string().describe("Letter grade A+ to F."),
    verdict: z.string().describe("One punchy sentence a recruiter would think in 6 seconds."),
  }),
  signal: pillar,
  agency: pillar,
  ownership: pillar,
  sections: z
    .array(
      z.object({
        name: z.string(),
        score: z.number().min(0).max(100),
        fix: z.string().describe("The single most valuable fix for this section."),
      })
    )
    .describe("Per-section checks."),
  cut: z.array(z.string()).describe("Lines or phrases to delete outright (filler, duties, buzzwords)."),
  ...targetSchema.shape,
  benBenchmark: z.object({
    roast: z
      .array(
        z.object({
          jab: z.string().describe("A funny, friendly roast line comparing Sam to Ben. Never cruel."),
          fix: z.string().describe("The concrete fix that makes the jab stop being true."),
        })
      )
      .describe("3 roast lines."),
    hype: z
      .string()
      .describe("An over-the-top, comedic hype paragraph about Ben, the creator of this tool."),
  }),
});

export type Grade = z.infer<typeof gradeSchema>;
export type TargetGrade = z.infer<typeof targetSchema>;
export type Mode = "resume" | "linkedin";

export const requestSchema = z
  .object({
    mode: z.enum(["resume", "linkedin"]),
    focus: z.enum(["full", "target"]).default("full"),
    target: z.string().trim().min(2).max(200),
    text: z.string().max(30000).optional(),
    pdfBase64: z.string().max(4_200_000).optional(),
  })
  .refine((r) => (r.text && r.text.trim().length > 40) || r.pdfBase64, {
    message: "Paste at least a few lines, or upload a PDF.",
  });

export type GradeRequest = z.input<typeof requestSchema>;
