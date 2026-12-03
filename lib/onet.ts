// Real job titles and in-demand tools for each occupation, from the O*NET 31.0 database
// (U.S. Department of Labor, CC BY 4.0: data/onet-keywords.json, built by
// scripts/build-onet.mjs). The plan pass picks the ones that fit the target.
import data from "../data/onet-keywords.json";

type Occ = { occupation: string; titles: string[]; tools: string[] };
const SOC = data.soc as Record<string, Occ>;

// Jobs whose BLS occupation is too broad for its titles to help (product managers are
// counted with IT managers): use the tools only.
const TOOLS_ONLY = new Set(["Product Management", "Investment Banking", "Investing (PE, Hedge Funds, Asset Mgmt)", "FP&A", "Deal Advisory & Valuation", "Acquisitions & Investments"]);

export function onetTerms(codes: string[], job?: string) {
  const occs = codes.map((c) => SOC[c]).filter(Boolean);
  if (!occs.length) return null;
  const titles = TOOLS_ONLY.has(job?.trim() ?? "") ? [] : [...new Set(occs.flatMap((o) => o.titles))].slice(0, 8);
  const tools = [...new Set(occs.flatMap((o) => o.tools))];
  const all = new Set([...titles, ...tools].map((t) => t.toLowerCase()));
  return {
    prompt: [
      `O*NET (U.S. Department of Labor) for ${occs.map((o) => o.occupation).join(" / ")}:`,
      titles.length ? `Job titles people in it hold: ${titles.join(", ")}.` : "",
      `Tools employers ask for most: ${tools.join(", ")}.`,
      "keywords: mix the target's own terms (methods, deal or product words) with the titles and tools above that fit this target and that a recruiter for it would type. Write O*NET terms exactly as listed.",
    ]
      .filter(Boolean)
      .join("\n"),
    has: (term: string) => all.has(term.trim().toLowerCase()),
  };
}
