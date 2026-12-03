// Pulls BLS OEWS (May 2025) employment for each occupation the target picker uses, in each
// metro the location picker knows, through the free BLS Public Data API (v1, no key).
// Run once and commit the output: node scripts/build-markets.mjs
// v1 allows 25 series per request and 25 requests a day, so this makes about 20 requests.
import { writeFileSync } from "node:fs";

import { METROS, SOCS } from "./codes.mjs";

const msas = [...new Set(Object.values(METROS).flat())];
const ids = [
  "OEUN000000000000000000001", // all US jobs
  ...SOCS.map((s) => `OEUN0000000000000${s}01`),
  ...msas.map((m) => `OEUM00${m}00000000000001`), // all jobs in each metro
  ...msas.flatMap((m) => SOCS.map((s) => `OEUM00${m}000000${s}01`)),
];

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

const out = {
  source: "U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics, May 2025",
  national: { total: values["OEUN000000000000000000001"], soc: Object.fromEntries(SOCS.map((s) => [s, values[`OEUN0000000000000${s}01`]])) },
  metros: Object.fromEntries(
    Object.entries(METROS).map(([name, codes]) => {
      const sum = (id) => codes.reduce((a, m) => a + (values[id(m)] ?? 0), 0);
      return [name, { total: sum((m) => `OEUM00${m}00000000000001`), soc: Object.fromEntries(SOCS.map((s) => [s, sum((m) => `OEUM00${m}000000${s}01`)])) }];
    })
  ),
};
writeFileSync(new URL("../data/oews-metros.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log("wrote data/oews-metros.json");
