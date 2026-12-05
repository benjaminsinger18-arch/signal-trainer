// What real model resumes look like, measured from career-center samples
// (data/resume-exemplars.json, built by scripts/build-exemplars.ts). The resume rule checks
// take their ranges from here, and the grader reads the same picture.
import data from "../data/resume-exemplars.json";

export const EXEMPLARS = data;
const n = data.norms;

// Ranges the checks use. Samples are the floor of "good": recruiter-ready resumes add
// numbers and results on top, so word counts get headroom above the samples' max.
export const RANGES = {
  words: { good: [Math.round(n.totalWords.min * 0.8), Math.round(n.totalWords.max * 1.6)] as const },
  bulletWords: { good: [Math.max(8, n.wordsPerBullet.min - 4), Math.min(30, n.wordsPerBullet.max)] as const },
  bulletsPerRole: { good: [1, Math.max(5, n.bulletsPerRole.max)] as const },
};

export const EXEMPLAR_SOURCES = [...new Set(data.samples.map((s) => s.school))];

// The block the grading passes read.
export function exemplarBlock() {
  return `REAL MODEL RESUMES (${data.samples.length} public samples from ${EXEMPLAR_SOURCES.join(" and ")}, measured by the server):
- Section order: Education first in ${n.educationFirstPct}%. Then Experience; Leadership/Activities and Projects as their own sections; Skills (grouped by category: "Technical: ...; Languages: ...") last, or right after Education for tech.
- Education block: school, degree, dates, GPA (${n.gpaPct}%), honors on the same lines. Relevant coursework is listed in ${n.courseworkPct}% (as an Education line or its own section). These are facts, not bullets: no verbs, no numbers needed.
- Roles: ${n.bulletsPerRole.min} to ${RANGES.bulletsPerRole.good[1]} bullets each, about ${n.wordsPerBullet.median} words per bullet; bullets or short paragraphs, one style throughout.
- Length: one page, about ${n.totalWords.median} words (${n.totalWords.min}-${n.totalWords.max}).
These samples set the STRUCTURE bar. The best real resumes for a selective role keep this structure and add a number or result to most work bullets.`;
}
