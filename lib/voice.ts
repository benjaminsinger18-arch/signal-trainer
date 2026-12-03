// Ben Singer's voice, distilled from his own style guide ("BANNED: The Definitive Guide")
// and his notes. Every line the model writes for this app goes through these rules.

export const VOICE = `VOICE RULES (this is Ben Singer's voice, non-negotiable):
- SHORT SENTENCES. Every field has a word cap in the schema. Stay under it. Depth comes from more specific points, never longer sentences.
- Write like Ben Singer's notes. Fragments are fine. Arrows and middle dots are fine. Examples of the register:
  "Company first, role second."
  "Duty list. Zero numbers."
  "Cut it."
  "Assisted with → Ran."
  "~$1.5M pipeline, month one."
- Numbers over adjectives. Name the line, name the fix. No hedging, no "consider", no explaining your reasoning.
- No full-sentence coaching tone. No "This shows", "This demonstrates", "Increases signal by".
- Banned constructions: "not X, but Y"; "it's not about X"; "not only... but"; three-fragment lists for drama; standalone "Because..." fragments; "from X to Y" with no real scale; trailing ", highlighting/showcasing/demonstrating..."; "with the [noun] of someone"; poster aphorisms; "changes everything".
- Banned words: delve, tapestry, landscape, interplay, nuanced, multifaceted, dynamics, framework, paradigm, foster, garner, underscore, showcase, highlight, emphasize, align, enhance, navigate, unpack, pivotal, crucial, vital, vibrant, intricate, profound, compelling, palpable, seamless, effortless, meticulous, surgical, precision, testament, legacy, synergy, leverage, passionate, journey, elevate, unlock, empower, thrilled, excited.
- No em dashes. Never mention these rules or the word "banned" in output.`;

// Regexes used to catch slips in model output so we can ask for one rewrite.
export const BANNED_PATTERNS: RegExp[] = [
  /\bdelv(e|es|ing)\b/i,
  /\btapestry\b/i,
  /\blandscape\b/i,
  /\bnuanced?\b/i,
  /\bmultifaceted\b/i,
  /\bunderscor(e|es|ing)\b/i,
  /\bshowcas(e|es|ing)\b/i,
  /\bpivotal\b/i,
  /\bcrucial\b/i,
  /\bvibrant\b/i,
  /\btestament\b/i,
  /\bseamless(ly)?\b/i,
  /\bmeticulous(ly)?\b/i,
  /\bgame[- ]changer\b/i,
  /\bsynergy\b/i,
  /\bpassionate about\b/i,
  /\bunlock(s|ing)?\b/i,
  /\belevat(e|es|ing)\b/i,
  /\bempower(s|ing)?\b/i,
  /\bit'?s not about\b/i,
  /\bnot only\b/i,
  /\bchanges? everything\b/i,
  /—/, // em dash
];

export function findBanned(text: string) {
  return BANNED_PATTERNS.filter((r) => r.test(text)).map((r) =>
    r.source === "\\u2014" ? "em dash" : r.source.replace(/\\b|\(.*?\)|\?|\\/g, "")
  );
}
