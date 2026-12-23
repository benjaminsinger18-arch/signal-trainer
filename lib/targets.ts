// The target picker: industry, then job, then niche, then (optional) location. Each level has
// an "Other" box: a typed industry, job or niche is graded as typed.
// Industries split by sector, plus big tech vs. startups by company stage. Startups means
// venture-backed in any sector, so a fintech startup is a startup, not financial services.
// Jobs are functions, broad and not overlapping within an industry. Every industry has
// HR (recruiting is a niche in it): recruiters are common and must never be graded as sales. Each list is sized
// to fill about four rows of pills (with the Other box) on desktop.

export type Industry = { id: string; label: string; phrase: string; jobs: string[] };

// Recruiters, sourcers, talent acquisition and HR, in every industry.
export const HR_JOB = "HR";

// Shown last in every industry's job list. Not in the lists themselves, so the target guess and
// the fit finder never pick it: only he can say he's undecided.
export const UNDECIDED_JOB = "Undecided";

const TECH_JOBS = [
  "Frontend Engineering",
  "Backend Engineering",
  "Data Science & Analytics",
  "Research (AI, UX, Market)",
  "Product Management",
  "Design",
  "GTM (Sales, Partnerships, Success)",
  "Marketing",
  HR_JOB,
  "FP&A",
  "Operations & Strategy",
  "Legal & Compliance",
];

export const INDUSTRIES: Industry[] = [
  {
    id: "finance",
    label: "Financial services",
    phrase: "a financial services firm",
    jobs: ["Investment Banking", "Sales & Trading", "Equity Research", "Wealth Management", "FP&A", "Investing (PE, Hedge Funds, Asset Mgmt)", "Commercial Banking & Credit", "Risk & Compliance", "Data & Analytics", "Operations", HR_JOB],
  },
  {
    id: "consulting",
    label: "Consulting & professional services",
    phrase: "a consulting or professional services firm",
    jobs: ["Management Consulting", "Technology Consulting", "Economic Consulting", "Audit", "Tax", "Deal Advisory & Valuation", "Risk Advisory", "Forensic Accounting", "Data & Analytics", "Cybersecurity", HR_JOB],
  },
  { id: "bigtech", label: "Big tech", phrase: "a large tech company", jobs: TECH_JOBS },
  { id: "startups", label: "Startups", phrase: "a venture-backed startup", jobs: TECH_JOBS },
  {
    id: "consumer",
    label: "Consumer & retail",
    phrase: "a consumer or retail company",
    jobs: ["Brand & Marketing", "Sales", "Merchandising & Buying", "E-commerce", "Supply Chain & Operations", "Research & Insights", "Data & Analytics", "FP&A", "Accounting", "Product Development", "Store Operations", HR_JOB],
  },
  {
    id: "healthcare",
    label: "Healthcare & life sciences",
    phrase: "a healthcare or life sciences company",
    jobs: ["Research & Development", "Clinical Operations", "Regulatory & Quality", "Healthcare Administration", "Public Health", "Sales", "Marketing", "Data & Analytics", "FP&A", "Accounting", "Medical Affairs", HR_JOB],
  },
  {
    id: "industrial",
    label: "Industrials & energy",
    phrase: "an industrial or energy company",
    jobs: ["Engineering", "Research & Development", "Project Management", "Supply Chain & Operations", "Sales", "Data & Analytics", "FP&A", "Accounting", "Environmental & Safety", "Procurement", HR_JOB],
  },
  {
    id: "realestate",
    label: "Real estate",
    phrase: "a real estate firm",
    jobs: ["Acquisitions & Investments", "Development", "Construction Management", "Asset & Property Management", "Brokerage & Leasing", "Lending & Finance", "Research & Market Analysis", "Accounting", "FP&A", HR_JOB],
  },
  {
    id: "media",
    label: "Media & entertainment",
    phrase: "a media or entertainment company",
    jobs: ["Content & Production", "Brand & Marketing", "Partnerships & Ad Sales", "Research & Insights", "Data & Analytics", "FP&A", "Accounting", "Communications & PR", "Business Development", "Social Media", HR_JOB],
  },
  {
    id: "education",
    label: "Education & academia",
    phrase: "a school, university or education organization",
    jobs: ["Teaching (K-12)", "Faculty & Lecturing", "Academic Research", "Admissions & Enrollment", "Student Affairs & Advising", "Career Services", "Instructional Design", "Education Administration", "Tutoring & Test Prep", "Fundraising & Advancement", HR_JOB],
  },
  {
    id: "public",
    label: "Government & nonprofit",
    phrase: "a government agency or nonprofit",
    jobs: ["Policy & Research", "Program Management", "Fundraising & Development", "Communications", "Finance & Accounting", "Operations", "Data & Evaluation", "Grants Management", "Legal & Compliance", HR_JOB],
  },
];

// The last industry pill. Like UNDECIDED_JOB, it stays out of INDUSTRIES so nothing picks it for him.
export const UNDECIDED_INDUSTRY = "Undecided";
export const isAnyIndustry = (id: string | undefined) => id?.trim().toLowerCase() === "undecided";
// Its jobs: functions most industries hire, ordered to fill four rows of pills. Every label is one of the lists' own, so niches,
// pay data and search terms work the same.
const ANY_INDUSTRY_JOBS = [
  "GTM (Sales, Partnerships, Success)",
  "Marketing",
  "Communications & PR",
  "Product Management",
  "Design",
  "Management Consulting",
  "FP&A",
  "Frontend Engineering",
  "Backend Engineering",
  HR_JOB,
  "Accounting",
  "Data & Analytics",
  "Operations & Strategy",
];
// The industry pills, ordered so they, Undecided and the Other box fill four rows.
export const INDUSTRY_PILLS = ["finance", "consulting", "bigtech", "startups", "consumer", "healthcare", "industrial", "media", "public", "realestate", "education"].flatMap(
  (id) => INDUSTRIES.find((i) => i.id === id) ?? []
);
export const jobsFor = (id: string | undefined) => (isAnyIndustry(id) ? ANY_INDUSTRY_JOBS : (industryFor(id)?.jobs ?? []));

// A picked industry id, or what he typed in the Other industry box.
export const industryFor = (id: string | undefined) => INDUSTRIES.find((i) => i.id === id);
// The words a typed industry reads as: "staffing" → "the staffing industry".
const typedPhrase = (t: string) => `the ${t.replace(/\s+industry$/i, "")} industry`;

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

const HR_LINE = "- HR (recruiting included) is a people function, not sales: judge hires, time to fill, offer-accept rate and pipeline of candidates, never quota or revenue.";

// The target as the grading passes read it. Picks from the list are labeled as his exact
// choice so the model doesn't rename "GTM (Sales, Partnerships, Success)" to "Sales Representative".
// A typed industry, job or niche is his own words and is graded as written.
export function targetBlock(target: string, industryId?: string, job?: string, niche?: string) {
  const ind = industryFor(industryId);
  const typedInd = !ind && industryId?.trim() ? industryId.trim() : "";
  const j = job?.trim();
  if ((!ind && !typedInd) || !j) return `TARGET DIRECTION (typed by him): ${target}`;
  if (isAnyIndustry(industryId)) {
    const open = j === UNDECIDED_JOB;
    return [
      `TARGET (he hasn't decided on an industry${open ? " or a job" : `; job ${ANY_INDUSTRY_JOBS.includes(j) ? "picked from the list" : "typed"} by him, use these exact words, never another role`}):`,
      "- Industry: undecided, open to any. Judge the function only. Never mark him down for not naming an industry or for coming from any one, and never assume one for him.",
      open
        ? `- Job: undecided. The TARGET job is the one closest to the work he does now: a recruiter's is ${HR_JOB}, a salesperson's is sales, a software engineer's is engineering. Grade, benchmark and rewrite for that job, and count his years in that function. Never mark him down for not naming one job.`
        : `- Job: ${j}${ANY_INDUSTRY_JOBS.includes(j) && /[(,&]/.test(j) ? " (covers every part named here)" : ""}`,
      ...(j === HR_JOB ? [HR_LINE] : []),
      ...(!open && niche?.trim() ? [`- Niche: ${niche.trim()}`] : []),
      "- Fit is scored on that job in whichever industry suits his background best, by the same rubric as a picked one. Below 50 only when his work is another function.",
      `- targetFit.summary names the 2 ${open ? "jobs, each with an industry," : "industries"} that fit him best.`,
    ].join("\n");
  }
  if (j === UNDECIDED_JOB)
    return [
      `TARGET (${ind ? "industry picked" : "industry typed"} by him; he hasn't decided on a job yet):`,
      `- Industry: ${ind ? `${ind.label} (${ind.phrase})` : typedInd}`,
      `- Job: undecided, open to any job in this industry${ind ? `: ${ind.jobs.join("; ")}` : ""}`,
      `- The TARGET job is the ${ind ? "listed job" : "job in this industry"} closest to the work he does now. Match on function, not on his past employers' industry: a recruiter's is ${HR_JOB}, a salesperson's is sales, a software engineer's is engineering. Grade, benchmark and rewrite for that job, and count his years in that function.`,
      "- Fit is scored on that closest job, by the same rubric as a picked job. Below 50 only when no job here matches his function. Never mark him down for not naming one job.",
      `- targetFit.summary names the 2 ${ind ? "listed jobs, in the list's words," : "jobs in this industry"} that fit him best.`,
    ].join("\n");
  const picked = Boolean(ind?.jobs.includes(j));
  return [
    `TARGET (${ind ? "industry picked" : "industry typed"}, ${picked ? "job picked from the list" : "job typed"} by him; use these exact words, never another role):`,
    `- Industry: ${ind ? `${ind.label} (${ind.phrase})` : typedInd}`,
    `- Job: ${j}${picked && /[(,&]/.test(j) ? " (covers every part named here)" : ""}`,
    ...(j === HR_JOB ? [HR_LINE] : []),
    ...(niche?.trim() ? [`- Niche: ${niche.trim()}`] : []),
  ].join("\n");
}

// What the page shows as the target: "Backend Engineering at a venture-backed startup".
// Location is left out: it's sent on its own (lib/markets.ts).
export function targetText(industryId: string, job: string, niche?: string) {
  const ind = industryFor(industryId);
  const typed = !ind && industryId.trim().length > 1 ? industryId.trim() : "";
  const j = job.trim();
  const n = niche?.trim();
  if (j.length < 2 || (!ind && !typed)) return "";
  return `${j === UNDECIDED_JOB ? "Any job" : j}${n ? ` (${n})` : ""} ${ind ? `at ${ind.phrase}` : isAnyIndustry(typed) ? "in any industry" : `in ${typedPhrase(typed)}`}`;
}
