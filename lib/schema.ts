import { z } from "zod";

// Every string has a hard word budget. Short is the voice.
const pillar = z.object({
  score: z.number().min(0).max(100),
  why: z.string().describe("Max 25 words. What drove the score, naming specific lines or sections. Fragments OK."),
  evidence: z.array(z.string()).describe("Up to 2 exact short quotes from the profile. Empty if none."),
  fix: z.string().describe("Max 20 words. The one change that raises this score most. Name the exact line or section and what to add."),
});

export const rewrite = z.object({
  before: z.string().describe("Exact line from the profile."),
  problem: z.string().describe("Max 15 words. The specific flaw in this exact line. e.g. 'Duty, no result. Who did you call, how many, what closed?'"),
  after: z
    .string()
    .describe("Rewritten bullet, max 25 words: verb + what + scale + result. [Brackets] for numbers he must fill in."),
});

export const roadmapItem = z.object({
  action: z.string().describe("Max 16 words. A specific thing to go do or build."),
  how: z.string().describe("Max 30 words. Concrete steps: counts, tools, who to contact, what to ship, how it lands on the resume."),
  timeframe: z.string().describe("Max 3 words. e.g. 'This weekend', '2 weeks'."),
  proves: z.string().describe("Max 6 words. What it proves to the target employer."),
});

export const targetSchema = z.object({
  targetFit: z.object({
    score: z.number().min(0).max(100),
    summary: z.string().describe("Max 20 words. Where he stands for this target."),
    gaps: z.array(z.string()).min(3).describe("3 to 5 missing proofs for this target, max 12 words each: the gap + how to close it."),
  }),
  rewrites: z.array(rewrite).min(3).describe("Rewrite every weak bullet, up to 8, weakest first. Aim each at the target."),
  roadmap: z.array(roadmapItem).min(4).describe("4 or 5 actions, biggest impact first, mix of this week and this month."),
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
        fix: z.string().describe("Max 25 words. What is wrong in this section and the exact change. Name lines."),
      })
    )
    .describe("One entry per section on the profile, max 6."),
  cut: z
    .array(z.object({ text: z.string().describe("Exact line or phrase to delete."), reason: z.string().describe("Max 8 words.") }))
    .describe("Up to 6 things to delete: filler, buzzwords, irrelevant jobs, objective statements, weak skills."),
  ...targetSchema.shape,
  benchmark: z.object({
    score: z.number().min(0).max(100).describe("What a strong hire for this exact target scores, usually 80-90."),
    has: z.array(z.string()).describe("Exactly 3 things the strong hire has that this profile lacks, max 7 words each."),
    ben: z.string().describe("Max 22 words. How Ben beats even this benchmark. Deadpan, one Ben fact."),
  }),
});

export type Check = { label: string; value: string; status: "good" | "ok" | "bad"; tip: string; examples?: string[] };
export type CraftReport = { score: number; checks: Check[]; pages: number | null; weakBullets: number };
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
