// About rating only: runs the shipped ABOUT prompt on about.json, one small request per About.
// Usage: zsh -ic 'node scripts/calib/about.mjs [model]'   (needs GEMINI_API_KEY)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL(".", import.meta.url));
const model = process.argv[2] ?? "gemini-3.5-flash-lite";
const src = readFileSync(`${dir}../../lib/prompts.ts`, "utf8");
const system = src.match(/const ABOUT = `([^`]*)`/)[1];
const T = ["humanity", "purpose", "readability", "conciseness", "originality"];
const trait = { type: "object", properties: { score: { type: "integer" }, fix: { type: "string", description: "Max 18 words. The one edit that raises this trait: quote his words and say what to do. Never add a win, a number or a metric. Empty when the score is 80 or more." } }, required: ["score", "fix"] };
const schema = { type: "object", properties: { about: { type: "object", properties: Object.fromEntries(T.map((t) => [t, trait])), required: T }, aiPercent: { type: "integer", description: "0-100: how much of his About reads as AI-written, as a share of the text. See the anchors." }, aiPhrases: { type: "array", items: { type: "string" }, description: "Up to 5 exact phrases from his About (2 to 10 words each) that read as AI-written or templated. Empty when it reads like a person." } }, required: ["about", "aiPercent", "aiPhrases"] };
const cases = JSON.parse(readFileSync(`${dir}about.json`, "utf8"));
const out = {};
const one = async (c) => {
  const body = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: `ABOUT SECTION:\n"""\n${c.text}\n"""\n\nRate it. Return only JSON that matches the schema.` }] }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0, seed: 7, thinkingConfig: { thinkingLevel: model.includes("3.1") ? "MINIMAL" : "LOW" } } };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(40000) });
  const j = await r.json();
  if (!r.ok) return console.log(c.id, r.status, j.error?.message?.slice(0, 90));
  const { about: a, aiPercent, aiPhrases } = JSON.parse(j.candidates[0].content.parts.map((p) => p.text ?? "").join(""));
  out[c.id] = a;
  console.log(c.id.padEnd(28), c.want.padEnd(5), String(Math.round(T.reduce((s, t) => s + a[t].score, 0) / 5)).padStart(3), T.map((t) => a[t].score).join(" "), `| AI ${aiPercent}%`, aiPhrases.join(" / "));
};
for (let i = 0; i < cases.length; i += 5) await Promise.all(cases.slice(i, i + 5).map(one));
writeFileSync(`${dir}about-last.json`, JSON.stringify(out, null, 1));
