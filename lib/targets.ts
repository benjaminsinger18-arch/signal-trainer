// The target picker: industry, then job, then (optional) location.
// Industries split by sector, plus big tech vs. startups by company stage. Startups means
// venture-backed in any sector, so a fintech startup is a startup, not financial services.
// Jobs are functions, broad and not overlapping within an industry. Each list is sized to fill
// about three rows of pills (with the Other job box) on desktop.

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
  "Operations & Strategy",
];

export const INDUSTRIES: Industry[] = [
  {
    id: "finance",
    label: "Financial services",
    phrase: "a financial services firm",
    jobs: ["Investment Banking", "Sales & Trading", "Wealth Management", "FP&A", "Investing (PE, Hedge Funds, Asset Mgmt)", "Commercial Banking & Credit", "Risk & Compliance", "Data & Analytics"],
  },
  {
    id: "consulting",
    label: "Consulting & professional services",
    phrase: "a consulting or professional services firm",
    jobs: ["Management Consulting", "Technology Consulting", "Audit", "Tax", "Deal Advisory & Valuation", "Risk Advisory", "Forensic Accounting", "Data & Analytics", "Cybersecurity", "HR"],
  },
  { id: "bigtech", label: "Big tech", phrase: "a large tech company", jobs: TECH_JOBS },
  { id: "startups", label: "Startups", phrase: "a venture-backed startup", jobs: TECH_JOBS },
  {
    id: "consumer",
    label: "Consumer & retail",
    phrase: "a consumer or retail company",
    jobs: ["Brand & Marketing", "Sales", "Merchandising & Buying", "E-commerce", "Supply Chain & Operations", "Data & Analytics", "FP&A", "Accounting", "Product Development", "Store Operations"],
  },
  {
    id: "healthcare",
    label: "Healthcare & life sciences",
    phrase: "a healthcare or life sciences company",
    jobs: ["Research & Development", "Clinical Operations", "Regulatory & Quality", "Healthcare Administration", "Sales", "Marketing", "Data & Analytics", "FP&A", "Accounting", "Medical Affairs"],
  },
  {
    id: "industrial",
    label: "Industrials & energy",
    phrase: "an industrial or energy company",
    jobs: ["Engineering", "Project Management", "Supply Chain & Operations", "Sales", "Data & Analytics", "FP&A", "Accounting", "Environmental & Safety", "Procurement"],
  },
  {
    id: "realestate",
    label: "Real estate",
    phrase: "a real estate firm",
    jobs: ["Acquisitions & Investments", "Development", "Asset & Property Management", "Brokerage & Leasing", "Lending & Finance", "Accounting", "FP&A"],
  },
  {
    id: "media",
    label: "Media & entertainment",
    phrase: "a media or entertainment company",
    jobs: ["Content & Production", "Brand & Marketing", "Partnerships & Ad Sales", "Data & Analytics", "FP&A", "Accounting", "Communications & PR", "Business Development", "Social Media"],
  },
  {
    id: "public",
    label: "Government & nonprofit",
    phrase: "a government agency or nonprofit",
    jobs: ["Policy & Research", "Program Management", "Fundraising & Development", "Communications", "Finance & Accounting", "Operations", "Data & Evaluation", "Grants Management"],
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
  "Denver",
  "Houston",
  "Atlanta",
  "Remote",
];

// The target as the grading passes read it. Picks from the list are labeled as his exact
// choice so the model doesn't rename "GTM (Sales, Partnerships, Success)" to "Sales Representative".
export function targetBlock(target: string, industryId?: string, job?: string, niche?: string) {
  const ind = INDUSTRIES.find((i) => i.id === industryId);
  const j = job?.trim();
  if (!ind || !j) return `TARGET DIRECTION (typed by him): ${target}`;
  const picked = ind.jobs.includes(j);
  return [
    `TARGET (${picked ? "picked from the list" : "industry picked, job typed"} by him; use these exact words, never another role):`,
    `- Industry: ${ind.label} (${ind.phrase})`,
    `- Job: ${j}${picked && /[(,&]/.test(j) ? " (covers every part named here)" : ""}`,
    ...(niche?.trim() ? [`- Niche: ${niche.trim()}`] : []),
  ].join("\n");
}

// What the page shows as the target: "Backend Engineering at a venture-backed startup".
// Location is left out: it's sent on its own (lib/location.ts, lib/markets.ts).
export function targetText(industryId: string, job: string, niche?: string) {
  const ind = INDUSTRIES.find((i) => i.id === industryId);
  const j = job.trim();
  const n = niche?.trim();
  return ind && j.length > 1 ? `${j}${n ? ` (${n})` : ""} at ${ind.phrase}` : "";
}
