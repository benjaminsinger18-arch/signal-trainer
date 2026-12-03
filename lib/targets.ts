import { tierFor } from "./markets";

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

// Each job's BLS occupation codes (SOC 2018), for the market data and the O*NET keywords.
// Several jobs share an occupation: BLS counts people by what they do, not by employer.
export const SOC: Record<string, string[]> = {
  "Investment Banking": ["132051"],
  "Sales & Trading": ["413031"],
  "Investing (PE, Hedge Funds, Asset Mgmt)": ["132051"],
  "Commercial Banking & Credit": ["132041"],
  "Wealth Management": ["132052"],
  "Risk & Compliance": ["131041"],
  "FP&A": ["132051"],
  Accounting: ["132011"],
  "Software Engineering": ["151252"],
  "Data & Analytics": ["152051"],
  Operations: ["131111"],
  "Management Consulting": ["131111"],
  "Technology Consulting": ["151211"],
  Audit: ["132011"],
  Tax: ["132011"],
  "Deal Advisory & Valuation": ["132051"],
  "Frontend Engineering": ["151254", "151252"],
  "Backend Engineering": ["151252"],
  "Data Science & Analytics": ["152051"],
  "Product Management": ["113021"],
  Design: ["151255"],
  "GTM (Sales, Partnerships, Success)": ["413091"],
  Marketing: ["131161"],
  "Operations & Strategy": ["131111"],
  "Brand & Marketing": ["131161"],
  Sales: ["413091"],
  "Merchandising & Buying": ["131020"],
  "E-commerce": ["131161"],
  "Supply Chain & Operations": ["131081"],
  "Research & Development": ["191042"],
  "Clinical Operations": ["191042"],
  "Regulatory & Quality": ["131041"],
  "Healthcare Administration": ["119111"],
  Engineering: ["172141"],
  "Project Management": ["131082"],
  "Acquisitions & Investments": ["132051"],
  Development: ["119141"],
  "Asset & Property Management": ["119141"],
  "Brokerage & Leasing": ["419022"],
  "Lending & Finance": ["132041"],
  "Content & Production": ["272012"],
  "Partnerships & Ad Sales": ["413011"],
  "Policy & Research": ["131111"],
  "Program Management": ["131082"],
  "Fundraising & Development": ["131131"],
  Communications: ["273031"],
  "Finance & Accounting": ["132011"],
};

// A job's codes. A typed-in job uses every code in its industry.
export function socFor(industryId: string | undefined, job: string | undefined): string[] {
  const own = job ? SOC[job.trim()] : undefined;
  if (own) return own;
  const ind = INDUSTRIES.find((i) => i.id === industryId);
  return [...new Set((ind?.jobs ?? []).flatMap((j) => SOC[j] ?? []))];
}

// Cities the market data covers, and what people type for them.
const CITY_ALIASES: Record<string, string[]> = {
  "New York City": ["nyc", "new york", "manhattan", "brooklyn", "jersey city"],
  "San Francisco Bay Area": ["sf", "san francisco", "bay area", "silicon valley", "san jose", "palo alto", "oakland", "mountain view"],
  Boston: ["boston", "cambridge"],
  Chicago: ["chicago"],
  "Los Angeles": ["la", "los angeles", "santa monica"],
  Seattle: ["seattle", "bellevue", "redmond"],
  "Washington, DC": ["dc", "washington", "arlington", "dmv"],
  Austin: ["austin"],
  Dallas: ["dallas", "fort worth", "dfw"],
  Houston: ["houston"],
  Atlanta: ["atlanta"],
  Charlotte: ["charlotte"],
  Denver: ["denver", "boulder"],
  Miami: ["miami"],
  Philadelphia: ["philadelphia", "philly"],
};

function cityFor(loc: string): string | null {
  const n = loc.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  for (const [city, names] of Object.entries(CITY_ALIASES))
    if (city.toLowerCase() === n || names.some((a) => n === a || (a.length > 3 && n.includes(a)) || n.startsWith(a + " "))) return city;
  return null;
}

// How competitive a city is for this job, from BLS data (lib/markets.ts). Shift moves the
// benchmark by a fixed amount per tier, so New York banking always sits above Dallas banking.
export type Market = { tier: 1 | 2 | 3; label: string; shift: number; why?: string };
const SHIFT = { 1: 4, 2: 0, 3: -5 } as const;
const LABEL = { 1: "most competitive", 2: "competitive", 3: "less competitive" } as const;

export function marketFor(industryId: string | undefined, job: string | undefined, location: string | undefined): Market | null {
  const loc = location?.trim();
  if (!loc) return null;
  // Remote roles draw applicants from everywhere: treat as a top market.
  if (/^remote$/i.test(loc)) return { tier: 1, label: "most competitive (remote draws applicants nationwide)", shift: SHIFT[1] };
  const city = cityFor(loc);
  const t = city ? tierFor(socFor(industryId, job), city) : null;
  if (!t) return null; // No data for this city or job: no shift, rather than a guess.
  return { tier: t.tier, label: LABEL[t.tier], shift: SHIFT[t.tier], why: t.why };
}
