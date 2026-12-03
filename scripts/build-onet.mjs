// Pulls each target job's real job titles and in-demand tools from the O*NET database
// (U.S. Department of Labor, CC BY 4.0). Run once and commit the output.
//   1. Download and unzip https://www.onetcenter.org/dl_files/database/db_31_0_csv.zip
//   2. node scripts/build-onet.mjs path/to/db_31_0_csv
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SOCS } from "./codes.mjs";

const dir = process.argv[2];
if (!dir) throw new Error("Pass the unzipped db_31_0_csv folder.");

// Minimal CSV reader: quoted fields may hold commas.
function rows(file) {
  const [head, ...lines] = readFileSync(join(dir, file), "utf8").trim().split(/\r?\n/);
  const split = (l) => [...l.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')).slice(0, -1);
  const keys = split(head);
  return lines.map((l) => Object.fromEntries(split(l).map((v, i) => [keys[i], v])));
}

// O*NET names tools formally; recruiters search the short name.
const SHORT = {
  "Structured query language SQL": "SQL", "Amazon Web Services AWS software": "AWS", "Microsoft Azure software": "Azure",
  "Hypertext markup language HTML": "HTML", "Cascading style sheets CSS": "CSS", "JavaScript Object Notation JSON": "JSON",
  "Google Angular": "Angular", "IBM Terraform": "Terraform", "Atlassian JIRA": "Jira", "Jenkins CI": "Jenkins",
  "Intuit QuickBooks": "QuickBooks", "Microsoft Excel": "Excel", "Microsoft PowerPoint": "PowerPoint",
  "Microsoft Power BI": "Power BI", "Microsoft Visio": "Visio", "Microsoft Dynamics": "Dynamics", "Oracle Java": "Java",
  "The MathWorks MATLAB": "MATLAB", "React": "React", "Node.js": "Node.js", "Bloomberg Professional": "Bloomberg",
};
// Everyone has these; they tell a recruiter nothing.
const SKIP = /^(Microsoft (Office|Outlook|Word|Teams|SharePoint|Windows)|Email|Web browser|Zoom|Google Workspace|Slack)\b/i;
const clean = (t) => SHORT[t] ?? t.replace(/ software$/i, "").trim();

const tools = rows("software_skills.csv");
const titles = rows("sample_of_reported_titles.csv");
const occ = rows("occupation_data.csv");
const out = {};
for (const soc of SOCS) {
  // BLS sometimes reports a group (13-1020) where O*NET splits it; use the right detail code.
  const OVERRIDE = { "131020": ["13-1022.00"] };
  const codes = OVERRIDE[soc] ?? [`${soc.slice(0, 2)}-${soc.slice(2)}.00`].filter((c) => occ.some((o) => o["O*NET-SOC Code"] === c));
  if (!codes.length) { console.warn("no O*NET occupation for", soc); continue; }
  const mine = tools.filter((t) => codes.includes(t["O*NET-SOC Code"]) && t["Hot Technology"] === "Y" && !SKIP.test(t["Workplace Example"]));
  // In-demand hot technologies (O*NET's flag for tools employers ask for most); plain hot ones only if few.
  const demand = mine.filter((t) => t["In Demand"] === "Y");
  const ranked = demand.length >= 5 ? demand : [...demand, ...mine.filter((t) => t["In Demand"] !== "Y")].slice(0, 8);
  const t = titles.filter((x) => codes.includes(x["O*NET-SOC Code"]));
  out[soc] = {
    occupation: occ.find((o) => o["O*NET-SOC Code"] === codes[0]).Title,
    titles: [...new Set([...t.filter((x) => x["Shown in My Next Move"] === "Y"), ...t].map((x) => x["Reported Job Title"]))].slice(0, 6),
    tools: [...new Set(ranked.map((x) => clean(x["Workplace Example"])))].slice(0, 30),
  };
}
writeFileSync(new URL("../data/onet-keywords.json", import.meta.url), JSON.stringify({ source: "O*NET 31.0 Database, U.S. Department of Labor, CC BY 4.0", soc: out }, null, 1) + "\n");
console.log("wrote data/onet-keywords.json for", Object.keys(out).length, "occupations");
