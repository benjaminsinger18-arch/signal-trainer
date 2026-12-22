// App grade vs the blind raters: node compare.mjs <last.json> <raterDirA> [raterDirB]. A is the reference.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const d = fileURLToPath(new URL(".", import.meta.url));
const [last, a, b] = process.argv.slice(2);
const score = (dir, f) => (dir && existsSync(`${d}${dir}/${f}.txt.md`) ? Number(readFileSync(`${d}${dir}/${f}.txt.md`, "utf8").match(/SCORE:\s*(\d+)/)?.[1]) : NaN);
const rows = JSON.parse(readFileSync(d + last, "utf8")).filter((r) => !r.error).map((r) => ({ f: r.file, app: r.score, a: score(a, r.file), b: score(b, r.file), P: Object.values(r.pillars).join("/"), fit: r.fit, checks: r.checks }));
for (const r of rows) console.log(r.f.padEnd(18), "app", r.app, "A", r.a, "B", r.b, "diff", r.app - r.a, Math.abs(r.app - r.a) > 8 ? "<<" : "", " P", r.P, "fit", r.fit, "checks", r.checks);
const ok = rows.filter((r) => !Number.isNaN(r.a));
const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
const rank = (x) => x.map((v) => x.filter((w) => w < v).length + (x.filter((w) => w === v).length - 1) / 2);
const corr = (x, y) => { const mx = mean(x), my = mean(y); return mean(x.map((v, i) => (v - mx) * (y[i] - my))) / Math.sqrt(mean(x.map((v) => (v - mx) ** 2)) * mean(y.map((v) => (v - my) ** 2))); };
console.log(`within 8: ${ok.filter((r) => Math.abs(r.app - r.a) <= 8).length}/${ok.length}  mean diff ${mean(ok.map((r) => r.app - r.a)).toFixed(1)}  mean abs ${mean(ok.map((r) => Math.abs(r.app - r.a))).toFixed(1)}  rank corr ${corr(rank(ok.map((r) => r.app)), rank(ok.map((r) => r.a))).toFixed(2)}`);
