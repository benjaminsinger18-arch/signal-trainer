// Structure stats from real sample resumes that university career centers publish as models.
// Only numbers and section names are kept, never the text or anyone's name. Run once, commit
// the output.
//   1. Download the PDFs listed in SOURCES below and extract each one's text to <id>.txt
//      (e.g. with unpdf's extractText).
//   2. npx tsx scripts/build-exemplars.ts path/to/folder
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseResume } from "../lib/resume";

const SOURCES = [
  { id: "harvard-business", family: "business", school: "Harvard Mignone Center for Career Success", url: "https://cdn-careerservices.fas.harvard.edu/wp-content/uploads/sites/161/2026/07/resume-sample.pdf" },
  { id: "harvard-tech", family: "tech", school: "Harvard Mignone Center for Career Success", url: "https://cdn-careerservices.fas.harvard.edu/wp-content/uploads/sites/161/2026/07/Harvard-College-CS-Resume-Example.pdf" },
  { id: "penn-cs", family: "tech", school: "Penn Career Services", url: "https://cdn.uconnectlabs.com/wp-content/uploads/sites/74/2026/06/Sample_Resume_Undergrad_ComputerScience.pdf" },
  { id: "penn-consulting", family: "consulting", school: "Penn Career Services", url: "https://cdn.uconnectlabs.com/wp-content/uploads/sites/74/2021/09/SampleConsultingResume.pdf" },
  { id: "penn-research", family: "research", school: "Penn Career Services", url: "https://cdn.uconnectlabs.com/wp-content/uploads/sites/74/2021/09/SampleResearchResume.pdf" },
];

const dir = process.argv[2];
if (!dir) throw new Error("Pass the folder of extracted .txt files.");

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

const samples = SOURCES.map((src) => {
  const text = readFileSync(join(dir, `${src.id}.txt`), "utf8");
  const p = parseResume(text);
  const roles = p.entries.filter((e) => e.bullets.length);
  const edu = p.sections.filter((s) => s.kind === "education").flatMap((s) => s.lines).join("\n");
  return {
    ...src,
    stage: "student",
    order: p.order,
    roles: roles.length,
    bulletsPerRole: roles.map((e) => e.bullets.length),
    wordsPerBullet: median(p.bullets.map(words)),
    numbersPct: Math.round((100 * p.bullets.filter((b) => /\d|%|\$/.test(b)).length) / Math.max(1, p.bullets.length)),
    totalWords: words(text),
    education: {
      first: p.order[0] === "education",
      gpa: /\bgpa\b/i.test(edu),
      coursework: /coursework/i.test(edu) || p.order.includes("coursework"),
      honors: /honou?rs|cum laude|dean'?s list|scholar/i.test(edu),
    },
    skillsSection: p.order.includes("skills"),
  };
});

const all = samples.flatMap((s) => s.bulletsPerRole);
const out = {
  note: "Structure stats from public sample resumes by university career centers. Text and names are not stored.",
  samples,
  norms: {
    bulletsPerRole: { median: median(all), min: Math.min(...all), max: Math.max(...all) },
    wordsPerBullet: { median: median(samples.map((s) => s.wordsPerBullet)), min: Math.min(...samples.map((s) => s.wordsPerBullet)), max: Math.max(...samples.map((s) => s.wordsPerBullet)) },
    totalWords: { median: median(samples.map((s) => s.totalWords)), min: Math.min(...samples.map((s) => s.totalWords)), max: Math.max(...samples.map((s) => s.totalWords)) },
    educationFirstPct: Math.round((100 * samples.filter((s) => s.education.first).length) / samples.length),
    courseworkPct: Math.round((100 * samples.filter((s) => s.education.coursework).length) / samples.length),
    gpaPct: Math.round((100 * samples.filter((s) => s.education.gpa).length) / samples.length),
    skillsPct: Math.round((100 * samples.filter((s) => s.skillsSection).length) / samples.length),
  },
};
writeFileSync(join(import.meta.dirname, "..", "data", "resume-exemplars.json"), JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out.norms, null, 2));
