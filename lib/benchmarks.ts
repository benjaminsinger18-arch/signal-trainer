// Real numbers behind the benchmark: what people who actually got the job had on their
// profile when they got the offer. Each figure is copied from its source; nothing here is
// estimated. Jobs no study covers get no facts, and the benchmark works as before.
//
// Source: Extern's analyses of public LinkedIn profiles of 2024-2026 summer interns at top
// firms, measured at offer time (9 to 12 months before the internship). Read in full Dec 2026.

type StageKey = "freshman" | "sophomore" | "junior" | "later";
export type Cohort = {
  id: string;
  who: string; // the population, for the prompt and the citation
  url: string;
  facts: string[]; // for the benchmark prompt
  byStage: Partial<Record<StageKey, string>>; // one line for the page, by his stage
  meanPrior: number; // average prior internships of hires
};

const EXTERN = "https://www.extern.com/post/intern-profile-analysis";

const COHORTS: Record<string, Cohort> = {
  ib: {
    id: "ib",
    who: "756 LinkedIn profiles of 2024-26 investment banking summer analysts at 16 top banks (Extern)",
    url: "https://www.extern.com/post/investment-banking-intern-profile-analysis",
    meanPrior: 2.35,
    facts: [
      "86% had at least one prior internship, 58% had two or more; 2.35 on average.",
      "Hires for the summer after junior year averaged 2.0 prior internships, and 71% had one in finance. Hires for the summer after sophomore year averaged 0.8, and 29% had one in finance.",
      "69% had a finance-relevant internship (PE/VC, corporate finance, accounting or consulting firms, equity research, wealth management). Only 6% had a prior investment banking internship.",
      "43% were in a student investment fund or finance club.",
      "For the class of 2026, 94% had a prior internship, up from 72% for 2023 and 2024.",
    ],
    byStage: {
      freshman: "Top-bank IB interns hired for sophomore summer already had 0.8 internships on average; 29% had one in finance.",
      sophomore: "Top-bank IB interns hired for sophomore summer had 0.8 internships on average; 29% had one in finance.",
      junior: "Top-bank IB interns hired for junior summer had 2.0 internships on average; 71% had one in finance.",
      later: "86% of top-bank IB interns had an internship before the offer, 2.35 on average; 43% were in a student fund or finance club.",
    },
  },
  consulting: {
    id: "consulting",
    who: "206 LinkedIn profiles of 2024-26 strategy consulting interns at MBB and boutique firms (Extern)",
    url: EXTERN,
    meanPrior: 3.17,
    facts: [
      "89% had at least one prior internship, 77% had two or more; 3.17 on average (MBB alone: 3.2).",
      "42% were in a student consulting club or had done a case competition.",
      "For the class of 2026, 88% had a prior internship, up from 68% for 2023.",
    ],
    byStage: {
      later: "Strategy consulting interns at MBB and boutiques had 3.17 internships on average before the offer; 77% had two or more.",
    },
  },
  big4: {
    id: "big4",
    who: "163 LinkedIn profiles of 2024-26 Big 4 audit and tax interns (Extern)",
    url: EXTERN,
    meanPrior: 1.59,
    facts: [
      "77% had at least one prior internship, 49% had two or more; 1.59 on average.",
      "84% were accounting majors. 53% had one prior accounting job, often at a local CPA firm or a company's finance team.",
      "About a third were in Beta Alpha Psi or a business fraternity.",
      "Hires came from 146 different schools; no school sent more than 3.",
    ],
    byStage: {
      later: "77% of Big 4 audit and tax interns had an internship before the offer (1.59 on average); 84% were accounting majors.",
    },
  },
  swe: {
    id: "swe",
    who: "403 LinkedIn profiles of 2024-26 software engineering interns at Amazon, Google, Microsoft, NVIDIA and other top tech firms (Extern)",
    url: "https://www.extern.com/post/swe-intern-profile-analysis",
    meanPrior: 1.73,
    facts: [
      "77% had a prior internship or research role, 48% had two or more; 1.73 on average. At the biggest names it was 2.16, and 57% had a prior internship titled software engineer.",
      "By the summer they interned for: junior-summer hires had 1.81 prior roles on average (77% in tech), sophomore-summer 1.15 (52%), freshman-summer 0.65 (31%).",
      "59% showed at least one project on their profile; 34% showed three or more. University research labs were the second most common prior role after dev internships.",
      "School tier made no measurable difference: hires from outside the top 100 averaged slightly more prior experience (1.85 vs 1.65).",
      "For the class of 2026, 81% had prior experience (1.99 on average), up from 33% (0.57) for 2023.",
    ],
    byStage: {
      freshman: "Top-tech SWE interns hired for freshman summer had 0.65 prior roles on average; 31% had tech experience.",
      sophomore: "Top-tech SWE interns hired for sophomore summer had 1.15 prior roles on average; 52% had tech experience.",
      junior: "Top-tech SWE interns hired for junior summer had 1.81 prior roles on average; 77% had tech experience.",
      later: "77% of top-tech SWE interns had an internship or research role before the offer, 2.16 on average at the biggest names.",
    },
  },
  ds: {
    id: "ds",
    who: "136 LinkedIn profiles of 2024-26 data science interns at top firms (Extern)",
    url: EXTERN,
    meanPrior: 2.11,
    facts: ["82% had at least one prior internship, 54% had two or more; 2.11 on average."],
    byStage: { later: "82% of data science interns at top firms had an internship before the offer, 2.11 on average." },
  },
};

// Which study covers which pick. Only where the study's population matches the job.
const COVER: Record<string, Record<string, string>> = {
  finance: { "Investment Banking": "ib", "Software Engineering": "swe" },
  consulting: { "Management Consulting": "consulting", Audit: "big4", Tax: "big4" },
  bigtech: { "Frontend Engineering": "swe", "Backend Engineering": "swe", "Data Science & Analytics": "ds" },
  startups: { "Frontend Engineering": "swe", "Backend Engineering": "swe", "Data Science & Analytics": "ds" },
};

export function cohortFor(industryId: string | undefined, job: string | undefined): Cohort | null {
  const id = industryId && job ? COVER[industryId]?.[job.trim()] : undefined;
  return id ? COHORTS[id] : null;
}

// His stage, from the server's read of his dates (lib/stage.ts label).
export function stageKey(label: string | undefined): StageKey {
  const l = (label ?? "").toLowerCase();
  return l.includes("freshman") || l.includes("incoming") ? "freshman" : l.includes("sophomore") ? "sophomore" : l.includes("junior") ? "junior" : "later";
}

// The facts block for the benchmark prompt.
export function factsBlock(c: Cohort) {
  return [`FACTS about people who actually got this job (${c.who}, measured at offer time):`, ...c.facts.map((f) => `- ${f}`)].join("\n");
}

// The one cited line under the benchmark.
export function citation(c: Cohort, stage: StageKey) {
  return { text: c.byStage[stage] ?? c.byStage.later ?? c.facts[0], source: c.who.replace(/^.*\((.+)\)$/, "$1"), n: c.who.split(" ")[0], url: c.url };
}

// How hard the field is, from how much hires had already done: the benchmark moves by
// about 3 points per prior internship above or below 2 (consulting +4, Big 4 -1).
export function fieldShift(c: Cohort) {
  return Math.max(-2, Math.min(4, Math.round((c.meanPrior - 2) * 3)));
}
