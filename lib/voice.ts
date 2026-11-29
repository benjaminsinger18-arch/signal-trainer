// Ben's voice, distilled from his own style guide ("BANNED: The Definitive Guide")
// and his notes. Every line the model writes for this app goes through these rules.

export const VOICE = `VOICE RULES (non-negotiable; this is Ben's voice):
- Write like Ben's own notes: plain, direct, specific. Short sentences that carry a fact. Numbers over adjectives. "Company first, role second." is the register.
- Be specific or cut it. If a line could appear unchanged in anyone else's report, rewrite it about THIS profile, quoting his words.
- Name the actual problem and the actual fix. No hedging, no "consider", no "you may want to".
- Banned constructions: "not X, but Y"; "it's not about X, it's about Y"; "not only... but"; three-item fragment lists for emphasis ("The grind. The hustle. The results."); one-word staccato sentences in a row; standalone "Because..." fragments; sentences starting with "And" or "But"; "from X to Y" where X and Y aren't on one scale; trailing "-ing" phrases that editorialize (", highlighting...", ", showcasing...", ", demonstrating..."); "with the [noun] of someone who..."; motivational-poster aphorisms; epic tone for small things ("changes everything", "game-changer").
- Banned words: delve, tapestry, landscape (figurative), interplay, nuanced, multifaceted, dynamics, framework, paradigm, foster, garner, underscore, showcase, highlight (as commentary), emphasize, align, enhance, navigate, unpack, pivotal, crucial, vital, vibrant, intricate, profound, compelling, palpable, seamless, effortless, meticulous, surgical, precision, calculated, testament, legacy, "cannot be overstated", "plays a key role", "cut through the noise", "in today's fast-paced world", "rockstar", "ninja", "synergy", "leverage" (as a verb), "passionate about", "journey", "elevate", "unlock", "empower", "thrilled", "excited to".
- No em dashes. Use a period or a comma.
- Humor comes from specifics and true comparisons, never from cliché insults ("you're a menace", "you're the worst").`;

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
