// A suite on the profile covers every tool in it: "Atlassian suite" means Jira and Confluence too.
const SUITES: { names: RegExp; tools: string[] }[] = [
  { names: /\batlassian\b/i, tools: ["jira", "confluence", "trello", "bitbucket", "loom", "jira service management", "statuspage"] },
  {
    names: /\b(microsoft|ms) (office|365)\b|\boffice 365\b|\bmicrosoft suite\b|\bms suite\b/i,
    tools: ["excel", "word", "powerpoint", "outlook", "teams", "onenote", "access", "sharepoint", "onedrive", "microsoft excel", "microsoft word", "microsoft powerpoint", "ms excel", "ms word", "ms powerpoint"],
  },
  { names: /\bgoogle workspace\b|\bg ?suite\b|\bgoogle suite\b/i, tools: ["google docs", "google sheets", "google slides", "gmail", "google drive", "google forms", "google meet", "sheets", "docs", "slides"] },
  {
    names: /\badobe (creative (cloud|suite)|suite|cc)\b/i,
    tools: ["photoshop", "illustrator", "indesign", "premiere pro", "premiere", "after effects", "lightroom", "adobe xd", "acrobat", "audition"],
  },
  { names: /\bhubspot (suite|platform|crm suite)\b|\bhubspot\b/i, tools: ["hubspot crm", "hubspot sales hub", "hubspot marketing hub", "sales hub", "marketing hub"] },
  { names: /\bsalesforce (suite|platform|clouds?)\b/i, tools: ["salesforce", "sales cloud", "service cloud", "marketing cloud", "pardot", "tableau", "slack"] },
  { names: /\bzoho (suite|one|workplace)\b/i, tools: ["zoho crm", "zoho books", "zoho projects", "zoho desk"] },
];

const norm = (s: string) => s.toLowerCase().replace(/^(microsoft|ms|google|adobe)\s+/, "").trim();

// True when the term is a tool inside a suite the text names.
export function suiteCovers(term: string, text: string) {
  const t = term.toLowerCase().trim();
  return SUITES.some((s) => s.names.test(text) && s.tools.some((tool) => tool === t || norm(tool) === norm(t)));
}

export const SUITE_RULE =
  "A suite he lists covers every tool in it (Atlassian suite = Jira, Confluence; Microsoft Office = Excel, Word, PowerPoint; Google Workspace = Docs, Sheets, Slides; Adobe Creative Cloud = Photoshop, Illustrator, InDesign). Never say he lacks one of those tools or tell him to add it.";
