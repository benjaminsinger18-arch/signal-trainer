// Pulls BLS OEWS (May 2025) employment for each occupation the target picker uses, in each
// metro the location picker knows, through the free BLS Public Data API (v1, no key).
// Run once and commit the output: node scripts/build-markets.mjs
// v1 allows 25 series per request and 25 requests a day. Codes already in the output file are
// kept, so adding a few codes only fetches those (node scripts/build-markets.mjs --all refetches).
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { METROS, SOCS } from "./codes.mjs";

const file = new URL("../data/oews-metros.json", import.meta.url);
const old = !process.argv.includes("--all") && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
const fetchSocs = old ? SOCS.filter((s) => !(s in old.national.soc)) : SOCS;
const msas = [...new Set(Object.values(METROS).flat())];
const ids = [
  ...(old ? [] : ["OEUN000000000000000000001"]), // all US jobs
  ...fetchSocs.map((s) => `OEUN0000000000000${s}01`),
  ...(old ? [] : msas.map((m) => `OEUM00${m}00000000000001`)), // all jobs in each metro
  ...msas.flatMap((m) => fetchSocs.map((s) => `OEUM00${m}000000${s}01`)),
];
console.log(`fetching ${fetchSocs.length} occupations`);

const values = {};
for (let i = 0; i < ids.length; i += 25) {
  const res = await fetch("https://api.bls.gov/publicAPI/v1/timeseries/data/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seriesid: ids.slice(i, i + 25), startyear: "2025", endyear: "2025" }),
  });
  const d = await res.json();
  if (d.status !== "REQUEST_SUCCEEDED") throw new Error(`BLS: ${d.status} ${JSON.stringify(d.message)}`);
  for (const s of d.Results.series) {
    const v = s.data?.[0]?.value;
    values[s.seriesID] = v && !isNaN(Number(v)) ? Number(v) : null; // suppressed estimates come back as "-"
  }
  console.log(`request ${i / 25 + 1}/${Math.ceil(ids.length / 25)}`);
}

const kept = (soc, val) => (old && !fetchSocs.includes(soc) ? val() : undefined);
const out = {
  source: "U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics, May 2025",
  national: {
    total: old ? old.national.total : values["OEUN000000000000000000001"],
    soc: Object.fromEntries(SOCS.map((s) => [s, kept(s, () => old.national.soc[s]) ?? values[`OEUN0000000000000${s}01`] ?? null])),
  },
  metros: Object.fromEntries(
    Object.entries(METROS).map(([name, codes]) => {
      const sum = (id) => codes.reduce((a, m) => a + (values[id(m)] ?? 0), 0);
      const was = old?.metros[name];
      return [name, {
        total: was ? was.total : sum((m) => `OEUM00${m}00000000000001`),
        soc: Object.fromEntries(SOCS.map((s) => [s, kept(s, () => was?.soc[s] ?? null) ?? sum((m) => `OEUM00${m}000000${s}01`)])),
      }];
    })
  ),
};
writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
console.log("wrote data/oews-metros.json");
