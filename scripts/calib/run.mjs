// Calibration: grade fictional LinkedIn profiles and compare with the band a recruiter would give.
// Usage: node run.mjs <baseUrl> [filter]   e.g. node run.mjs http://localhost:3457
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL(".", import.meta.url));
const [base, only] = process.argv.slice(2);
const P = { education: "a school, university or education organization", bigtech: "a large tech company", startups: "a venture-backed startup", finance: "a financial services firm", consumer: "a consumer or retail company" };
// [file, industry, job, min, max]
const cases = [
  ["creator_pm", "bigtech", "Product Management", 90, 100],
  ["creative_designer", "bigtech", "Design", 86, 98],
  ["solid_eng_manager", "bigtech", "Backend Engineering", 80, 92],
  ["researcher_ml", "bigtech", "Data Science & Analytics", 88, 100],
  ["sales_star", "startups", "GTM (Sales, Partnerships, Success)", 90, 100],
  ["career_changer", "bigtech", "Product Management", 76, 87],
  ["avg_new_grad", "finance", "Data & Analytics", 66, 78],
  ["larper", "startups", "Product Management", 40, 58],
  ["aspiring_student", "consumer", "Brand & Marketing", 38, 55],
  ["creator_sparse", "bigtech", "Product Management", 90, 100],
  ["creative_sparse", "bigtech", "Marketing", 86, 98],
  ["operator_sparse", "startups", "Operations & Strategy", 84, 94],
  ["student_founder", "startups", "Product Management", 84, 95],
  ["thin_recent_grad", "finance", "Investment Banking", 25, 40],
  ["lazy_outdated", "startups", "GTM (Sales, Partnerships, Success)", 25, 42],
  ["star_recruiter", "bigtech", "HR", 90, 100],
];
// CASES=random10 grades the random set in random10.json (profiles in profiles4/) instead.
const set = process.env.CASES;
const extra = set ? JSON.parse(readFileSync(`${dir}${set}.json`, "utf8")).cases.map((c) => [c.id, c.industry, c.job, c.band[0], c.band[1], c.phrase]) : null;
const pick = (extra ?? cases).filter((c) => !only || c[0].includes(only));
const mode = set ? (JSON.parse(readFileSync(`${dir}${set}.json`, "utf8")).mode ?? "linkedin") : "linkedin";
const pdir = set ? (JSON.parse(readFileSync(`${dir}${set}.json`, "utf8")).profiles ?? "profiles4") : "profiles";
const K = mode === "resume" ? ["signal", "agency", "ownership", "intelligence", "presentation"] : ["findability", "hook", "proof", "credibility", "story"];
const out = [];
for (const [file, industry, job, lo, hi, phrase] of pick) {
  const text = readFileSync(`${dir}${pdir}/${file}.txt.md`, "utf8");
  const body = { mode, focus: "full", target: `${job} at ${phrase ?? P[industry]}`, industry, job, text };
  let g;
  for (let a = 0; a < 4; a++) {
    const r = await fetch(base + "/api/grade", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    g = await r.json().catch(() => ({}));
    if (r.ok) break;
    console.error(file, r.status, JSON.stringify(g).slice(0, 160));
    g = null;
    await new Promise((s) => setTimeout(s, 20000));
  }
  if (!g) { out.push({ file, error: true }); continue; }
  const s = g.overall.score;
  const ok = s >= lo && s <= hi;
  const row = {
    file, score: s, want: `${lo}-${hi}`, ok,
    raw: g.overall.rawExact, fit: g.fit?.score, loc: g.overall.location?.factor, checks: g.craft?.score,
    pillars: Object.fromEntries(K.map((k) => [k, g[k]?.score ?? g.pillars?.[k]?.score])),
    ai: Object.fromEntries(K.map((k) => [k, g.measured?.[k]?.ai])),
    measured: Object.fromEntries(K.map((k) => [k, g.measured?.[k]?.score])),
    bad: (g.craft?.checks ?? []).filter((c) => c.status === "bad").map((c) => c.label),
    by: g.answeredBy ?? null,
    quotes: (g.quotes ?? g.headerQuotes ?? []).map?.((q) => q.score ?? q.rating) ?? null,
  };
  out.push(row);
  console.log(`${ok ? "OK  " : "MISS"} ${file.padEnd(18)} ${String(s).padStart(3)} want ${row.want}  raw ${row.raw} fit ${row.fit} loc ${row.loc} checks ${row.checks}  P ${JSON.stringify(row.pillars)} AI ${JSON.stringify(row.ai)} bad ${row.bad.join(",")} by ${[...new Set(Object.values(row.by ?? {}))].join("+")}`);
}
writeFileSync(`${dir}${set ? set + "-" : ""}${process.env.TAG ? process.env.TAG + "-" : ""}last.json`, JSON.stringify(out, null, 1));
const miss = out.filter((r) => !r.ok).length;
console.log(`${out.length - miss}/${out.length} in band`);
