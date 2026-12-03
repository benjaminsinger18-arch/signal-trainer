// The target picker: industry, then job, then (optional) location.
// Industries split by sector, plus big tech vs. startups by company stage. Startups means
// venture-backed in any sector, so a fintech startup is a startup, not financial services.
// Jobs are functions, broad and not overlapping within an industry.

export type Industry = { id: string; label: string; phrase: string; jobs: string[] };

const TECH_JOBS = [
  "Frontend Engineering",
  "Backend Engineering",
  "Data Science & Analytics",
  "Product Management",
  "Design",
  "GTM (Sales, Partnerships, Success)",
  "Marketing",
  "FP&A",
  "Accounting",
  "Operations & Strategy",
];

export const INDUSTRIES: Industry[] = [
  {
    id: "finance",
    label: "Financial services",
    phrase: "a financial services firm",
    jobs: [
      "Investment Banking",
      "Sales & Trading",
      "Investing (PE, Hedge Funds, Asset Mgmt)",
      "Commercial Banking & Credit",
      "Wealth Management",
      "Risk & Compliance",
      "FP&A",
      "Accounting",
      "Software Engineering",
      "Data & Analytics",
      "Operations",
    ],
  },
  {
    id: "consulting",
    label: "Consulting & professional services",
    phrase: "a consulting or professional services firm",
    jobs: ["Management Consulting", "Technology Consulting", "Audit", "Tax", "Deal Advisory & Valuation"],
  },
  { id: "bigtech", label: "Big tech", phrase: "a large tech company", jobs: TECH_JOBS },
  { id: "startups", label: "Startups", phrase: "a venture-backed startup", jobs: TECH_JOBS },
  {
    id: "consumer",
    label: "Consumer & retail",
    phrase: "a consumer or retail company",
    jobs: ["Brand & Marketing", "Sales", "Merchandising & Buying", "E-commerce", "Supply Chain & Operations", "Data & Analytics", "FP&A", "Accounting"],
  },
  {
    id: "healthcare",
    label: "Healthcare & life sciences",
    phrase: "a healthcare or life sciences company",
    jobs: [
      "Research & Development",
      "Clinical Operations",
      "Regulatory & Quality",
      "Healthcare Administration",
      "Sales",
      "Marketing",
      "Data & Analytics",
      "FP&A",
      "Accounting",
    ],
  },
  {
    id: "industrial",
    label: "Industrials & energy",
    phrase: "an industrial or energy company",
    jobs: ["Engineering", "Project Management", "Supply Chain & Operations", "Sales", "Data & Analytics", "FP&A", "Accounting"],
  },
  {
    id: "realestate",
    label: "Real estate",
    phrase: "a real estate firm",
    jobs: ["Acquisitions & Investments", "Development", "Asset & Property Management", "Brokerage & Leasing", "Lending & Finance", "Accounting"],
  },
  {
    id: "media",
    label: "Media & entertainment",
    phrase: "a media or entertainment company",
    jobs: ["Content & Production", "Brand & Marketing", "Partnerships & Ad Sales", "Data & Analytics", "FP&A", "Accounting"],
  },
  {
    id: "public",
    label: "Government & nonprofit",
    phrase: "a government agency or nonprofit",
    jobs: ["Policy & Research", "Program Management", "Fundraising & Development", "Communications", "Finance & Accounting", "Operations"],
  },
];

export const LOCATIONS = [
  "New York City",
  "San Francisco Bay Area",
  "Boston",
  "Chicago",
  "Los Angeles",
  "Seattle",
  "Washington, DC",
  "Austin",
  "Dallas",
  "Remote",
];

// What the grader reads as the target: "Backend Engineering at a venture-backed startup".
// Location is left out on purpose: it moves the benchmark, never the grade.
export function targetText(industryId: string, job: string) {
  const ind = INDUSTRIES.find((i) => i.id === industryId);
  const j = job.trim();
  return ind && j.length > 1 ? `${j} at ${ind.phrase}` : "";
}

// How competitive a market is for this industry: 1 = the most competitive, 2 = competitive,
// 3 = less competitive. The benchmark moves by a fixed amount per tier, so the same profile
// always faces a higher bar in New York banking than in Dallas banking.
const TOP: Record<string, { 1: string[]; 2: string[] }> = {
  finance: { 1: ["New York City"], 2: ["San Francisco Bay Area", "Boston", "Chicago", "Los Angeles", "Washington, DC"] },
  consulting: { 1: ["New York City", "Boston", "Chicago", "San Francisco Bay Area"], 2: ["Washington, DC", "Los Angeles", "Dallas"] },
  bigtech: { 1: ["San Francisco Bay Area", "Seattle"], 2: ["New York City", "Boston", "Los Angeles", "Austin"] },
  startups: { 1: ["San Francisco Bay Area", "New York City"], 2: ["Boston", "Los Angeles", "Austin", "Seattle"] },
  media: { 1: ["Los Angeles", "New York City"], 2: ["San Francisco Bay Area", "Chicago"] },
  public: { 1: ["Washington, DC"], 2: ["New York City", "Boston", "San Francisco Bay Area"] },
};
const DEFAULT_TOP = { 1: ["New York City", "San Francisco Bay Area"], 2: ["Boston", "Chicago", "Los Angeles", "Seattle", "Washington, DC"] };

export type Market = { tier: 1 | 2 | 3; label: string; shift: number };

export function marketFor(industryId: string | undefined, location: string | undefined): Market | null {
  const loc = location?.trim();
  if (!loc) return null;
  // Remote roles draw applicants from everywhere: treat as a top market.
  if (/^remote$/i.test(loc)) return { tier: 1, label: "most competitive (remote draws national applicants)", shift: 4 };
  const top = (industryId && TOP[industryId]) || DEFAULT_TOP;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  const is = (list: string[]) => list.some((l) => norm(l) === norm(loc) || (norm(loc).length > 3 && norm(l).includes(norm(loc))));
  if (is(top[1])) return { tier: 1, label: "most competitive", shift: 4 };
  if (is(top[2])) return { tier: 2, label: "competitive", shift: 0 };
  return { tier: 3, label: "less competitive", shift: -5 };
}
