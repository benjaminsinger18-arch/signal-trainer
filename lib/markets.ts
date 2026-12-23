// How competitive each city is for a job, from U.S. Bureau of Labor Statistics data
// (OEWS, May 2025: data/oews-metros.json, built by scripts/build-markets.mjs).
// A city ranks high when the job is both concentrated there (location quotient: its share
// of local jobs vs. its share of all U.S. jobs) and the local pool is big. That's where
// the most selective employers cluster and where the strongest applicants go.
import oews from "../data/oews-metros.json";
import { isAnyIndustry, jobsFor } from "./targets";

// Server only: the page never imports this file, so the data stays off the browser.

type Metro = { total: number; soc: Record<string, number | null> };
const national = oews.national as Metro;
const metros = oews.metros as Record<string, Metro>;

function strength(codes: string[], city: string) {
  const m = metros[city];
  const us = codes.reduce((a, c) => a + (national.soc[c] ?? 0), 0);
  const here = codes.reduce((a, c) => a + (m?.soc[c] ?? 0), 0);
  if (!m || !us || !here) return null;
  const lq = here / m.total / (us / national.total);
  const share = (here / us) * 100; // % of the country's jobs of this kind
  return { lq, share, score: lq * Math.sqrt(share) };
}

// Tier 1: at least half the top city's strength and really concentrated (LQ 1.3+), so a
// job spread evenly across the country doesn't make every city "most competitive".
// Tier 3: under a quarter of the top city's strength, or less concentrated than the U.S.
export function tierFor(codes: string[], city: string): { tier: 1 | 2 | 3; why: string } | null {
  if (!codes.length) return null;
  const s = strength(codes, city);
  if (!s) return null;
  const top = Math.max(...Object.keys(metros).map((c) => strength(codes, c)?.score ?? 0));
  const tier = s.score >= 0.5 * top && s.lq >= 1.3 ? 1 : s.score >= 0.25 * top && s.lq >= 0.9 ? 2 : 3;
  const why = `${s.share.toFixed(1)}% of U.S. jobs like this, ${s.lq.toFixed(1)}× as concentrated as the U.S. average (BLS, May 2025)`;
  return { tier, why };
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
  "Risk Advisory": ["131041"],
  "Forensic Accounting": ["132011"],
  Cybersecurity: ["151211"],
  HR: ["131071", "113121"],
  "Research (AI, UX, Market)": ["151221", "193022", "131161"],
  "Legal & Compliance": ["232011", "131041"],
  "Equity Research": ["132051"],
  "Economic Consulting": ["193011"],
  "Research & Insights": ["131161", "193022"],
  "Research & Market Analysis": ["131161"],
  "Public Health": ["191041", "211091"],
  "Construction Management": ["119021"],
  "Teaching (K-12)": ["252021", "252031"],
  "Faculty & Lecturing": ["251199"],
  "Academic Research": ["194061", "191042"],
  "Admissions & Enrollment": ["119033"],
  "Student Affairs & Advising": ["211012", "119033"],
  "Career Services": ["211012"],
  "Instructional Design": ["259031"],
  "Education Administration": ["119032", "119033"],
  "Tutoring & Test Prep": ["253041"],
  "Fundraising & Advancement": ["131131"],
  "Product Development": ["131161"],
  "Store Operations": ["131081"],
  "Medical Affairs": ["191042"],
  "Environmental & Safety": ["131041"],
  Procurement: ["131020"],
  "Communications & PR": ["273031"],
  "Business Development": ["413091"],
  "Social Media": ["131161"],
  "Data & Evaluation": ["152051"],
  "Grants Management": ["131131"],
};

// A job's codes. A typed-in job uses every code in its industry.
export function socFor(industryId: string | undefined, job: string | undefined): string[] {
  const own = job ? SOC[job.trim()] : undefined;
  if (own) return own;
  if (isAnyIndustry(industryId)) return []; // every job in every industry says nothing
  return [...new Set(jobsFor(industryId).flatMap((j) => SOC[j] ?? []))];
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

export function cityFor(loc: string): string | null {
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
