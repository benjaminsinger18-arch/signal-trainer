// Usage: node run.mjs <baseUrl> [caseFilter]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const base = process.argv[2];
const only = process.argv[3];
const dir = fileURLToPath(new URL(".", import.meta.url));
const P = { finance: "a financial services firm", bigtech: "a large tech company", startups: "a venture-backed startup", consumer: "a consumer or retail company", healthcare: "a healthcare or life sciences company" };
const cases = [
  ["swe_resume", "resume", "bigtech", "Backend Engineering"],
  ["swe_resume", "resume", "bigtech", "Product Management"],
  ["swe_resume", "resume", "bigtech", "Design"],
  ["swe_resume", "resume", "finance", "Investment Banking"],
  ["swe_resume", "resume", "consumer", "Brand & Marketing"],
  ["ib_resume", "resume", "finance", "Investment Banking"],
  ["ib_resume", "resume", "finance", "Risk & Compliance"],
  ["ib_resume", "resume", "bigtech", "Backend Engineering"],
  ["swe_linkedin", "linkedin", "bigtech", "Backend Engineering"],
  ["swe_linkedin", "linkedin", "finance", "Investment Banking"],
  ["mkt_linkedin", "linkedin", "consumer", "Brand & Marketing"],
  ["mkt_linkedin", "linkedin", "consumer", "Supply Chain & Operations"],
  ["mkt_linkedin", "linkedin", "bigtech", "Backend Engineering"],
].filter((c) => !only || c.join(" ").includes(only));
async function one([file, mode, industry, job]) {
  const text = readFileSync(dir + file + ".txt", "utf8");
  const body = { mode, focus: "full", target: `${job} at ${P[industry]}`, industry, job, text };
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(base + "/api/grade", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const g = await r.json();
    if (r.ok) {
      const K = mode === "linkedin" ? ["findability", "hook", "proof", "credibility", "story"] : ["signal", "agency", "ownership", "intelligence", "presentation"];
      const pillars = K.map((k) => `${k.slice(0, 4)}${g[k]?.score}`).join(" ");
      return `${file.padEnd(13)} ${(industry + "/" + job).padEnd(38)} ${String(g.overall.score).padStart(3)} ${g.overall.grade.padEnd(3)} fit=${g.targetFit?.score ?? g.fit?.score ?? "-"} raw=${g.overall.raw ?? "-"} | ${pillars}`;
    }
    if (r.status !== 429 && r.status < 500) return `${file} ${job}: HTTP ${r.status} ${JSON.stringify(g).slice(0, 120)}`;
    await new Promise((res) => setTimeout(res, 15000));
  }
  return `${file} ${job}: failed`;
}
for (const c of cases) console.log(await one(c));
