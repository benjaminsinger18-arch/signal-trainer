import { z } from "zod";

// Every string has a hard word budget. Short is the voice.
const pillar = z.object({
  score: z.number().min(0).max(100),
  why: z.string().describe("Max 12 words. Fragment OK. e.g. 'Duty list. Zero numbers.'"),
  evidence: z.array(z.string()).describe("Up to 2 exact short quotes from the profile. Empty if none."),
});

export const rewrite = z.object({
  before: z.string().describe("Exact line from the profile."),
  after: z
    .string()
    .describe("Rewritten bullet, max 20 words: verb + what + number. [Brackets] for numbers he must fill in."),
  why: z.string().describe("Max 6 words. e.g. 'Adds scope + a number.'"),
});

export const roadmapItem = z.object({
  action: z.string().describe("Max 14 words. A specific thing to go do or build."),
  timeframe: z.string().describe("Max 3 words. e.g. 'This weekend', '2 weeks'."),
  proves: z.string().describe("Max 6 words. What it proves to the target employer."),
});

export const targetSchema = z.object({
  targetFit: z.object({
    score: z.number().min(0).max(100),
    summary: z.string().describe("Max 20 words. Where he stands for this target."),
    gaps: z.array(z.string()).describe("Exactly 3 missing proofs, max 6 words each."),
  }),
  rewrites: z.array(rewrite).describe("Exactly 3 rewrites, weakest lines first."),
  roadmap: z.array(roadmapItem).describe("Exactly 3 actions, biggest impact first."),
});

export const gradeSchema = z.object({
  overall: z.object({
    score: z.number().min(0).max(100),
    grade: z.string().describe("Letter grade A+ to F. The server recomputes score and grade."),
    verdict: z.string().describe("Max 10 words. What a recruiter thinks in 6 seconds."),
  }),
  signal: pillar,
  agency: pillar,
  ownership: pillar,
  intelligence: pillar,
  presentation: pillar,
  sections: z
    .array(
      z.object({
        name: z.string().describe("One or two words."),
        score: z.number().min(0).max(100),
        fix: z.string().describe("Max 10 words."),
      })
    )
    .describe("One entry per section, max 5."),
  cut: z.array(z.string()).describe("Up to 4 exact lines or words to delete."),
  ...targetSchema.shape,
  benchmark: z.object({
    score: z.number().min(0).max(100).describe("What a strong hire for this exact target scores, usually 80-90."),
    has: z.array(z.string()).describe("Exactly 3 things the strong hire has that this profile lacks, max 7 words each."),
    ben: z.string().describe("Max 22 words. How Ben beats even this benchmark. Deadpan, one Ben fact."),
  }),
});

export type Check = { label: string; value: string; status: "good" | "ok" | "bad"; tip: string };
export type CraftReport = { score: number; checks: Check[]; pages: number | null };
// What the API returns: the model's grade plus server-computed fields.
export type Grade = z.infer<typeof gradeSchema> & { isBen: boolean; craft: CraftReport | null };
export type TargetGrade = z.infer<typeof targetSchema> & { isBen: boolean };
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
    message: "Paste a few lines or upload a PDF.",
  });

export type GradeRequest = z.input<typeof requestSchema>;
