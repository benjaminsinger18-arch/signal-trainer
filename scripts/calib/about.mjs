// About rating only: runs the shipped ABOUT prompt on about.json, one small request per About.
// Usage: zsh -ic 'node scripts/calib/about.mjs [model]'   (needs GEMINI_API_KEY)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL(".", import.meta.url));
const model = process.argv[2] ?? "gemini-3.5-flash-lite";
const src = readFileSync(`${dir}../../lib/prompts.ts`, "utf8");
const system = src.match(/const ABOUT = `([^`]*)`/)[1];
const T = ["humanity", "purpose", "readability", "conciseness", "logic"];
const trait = { type: "object", properties: { score: { type: "integer" }, fix: { type: "string", description: "Max 18 words. The edit that removes the fault: quote his words and say what to do. Never add a win, a number or a metric. Empty when there is no fault." } }, required: ["score", "fix"] };
const schema = { type: "object", properties: { about: { type: "object", properties: Object.fromEntries(T.map((t) => [t, trait])), required: T }, aiPercent: { type: "integer", description: "0-100: how likely the whole About was written by a chat AI. Judge the section as one piece, never single words. See the anchors." } }, required: ["about", "aiPercent"] };
const cases = JSON.parse(readFileSync(`${dir}about.json`, "utf8"));
const out = {};
let stop = false;
const one = async (c) => {
  const body = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: `ABOUT SECTION:\n"""\n${c.text}\n"""\n\nRate it. Return only JSON that matches the schema.` }] }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0, seed: 7, thinkingConfig: { thinkingLevel: model.includes("3.1") ? "MINIMAL" : "LOW" } } };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(40000) });
  const j = await r.json();
  if (!r.ok) {
    stop = true;
    return console.log(c.id, r.status, JSON.stringify(j.error).slice(0, 900));
  }
  const { about: a, aiPercent } = JSON.parse(j.candidates[0].content.parts.map((p) => p.text ?? "").join(""));
  out[c.id] = a;
  console.log(c.id.padEnd(28), c.want.padEnd(5), String(Math.min(Math.round(T.reduce((s, t) => s + a[t].score, 0) / 5), Math.min(...T.map((t) => a[t].score)) + 20)).padStart(3), T.map((t) => a[t].score).join(" "), `| AI ${aiPercent}%`);
};
// One at a time, 4.5 s apart (under the free per-minute limit). Stops at the first refusal.
const only = process.argv[3]?.split(",");
for (const c of cases.filter((c) => !only || only.some((o) => c.id.startsWith(o)))) {
  if (stop) break;
  await one(c);
  await new Promise((r) => setTimeout(r, 4500));
}
writeFileSync(`${dir}about-last.json`, JSON.stringify(out, null, 1));
