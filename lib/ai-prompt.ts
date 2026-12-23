import { aiHit } from "./ai-language";
import { aboutClear, headlineClear } from "./clear";
import { ABOUT_TRAITS } from "./pillars";
import { openCuts } from "./one-fix";
import type { Grade } from "./schema";

// One prompt that hands the grade to any chat AI (ChatGPT, Claude, Gemini, Copilot) so it can make the edits.
// Plain text on purpose: it works pasted into a chat box, attached as a file, or sent as a link.

const line = (s: string) => s.replace(/\s+/g, " ").trim();

export function buildAiPrompt(grade: Grade, target: string, profileText?: string, agent = false): string {
  const li = grade.mode === "linkedin" && "headline" in grade ? grade : null;
  const what = li ? "LinkedIn profile" : "resume";
  const out: string[] = [];

  out.push(
    `You are editing my ${what} for this target job: ${target}.`,
    `Signal Trainer graded it ${grade.overall.score}/100 (${grade.overall.grade}). Verdict: ${line(grade.overall.verdict)}`,
    "",
    "Apply the changes below. Rules:",
    "- Use my real facts only. Never invent employers, titles, dates, tools or numbers.",
    "- Anything in [brackets] is a number or detail only I know. Before you finish, ask me for each one in a single short list, then fill them in.",
    "- Keep lines marked KEEP exactly as they are.",
    "- Keep my voice: short, concrete, no buzzwords.",
    ...(agent
      ? [
          li
            ? "- You're running on my computer. Write the finished profile to linkedin-updates.md in my Downloads folder, one block per LinkedIn section, ready to paste."
            : "- You're running on my computer. Find my resume: look in Downloads, Documents and Desktop for the newest .docx, .pdf, .md, .tex or .txt with resume or CV in the name. If there's more than one, ask me which. Save a backup copy next to it first, then edit it in place and keep its formatting. If it's a PDF, write the revised text to resume-revised.md next to it instead.",
        ]
      : []),
    li
      ? "- When done, give me each LinkedIn section (Headline, About, each Experience entry, Skills) as its own block, ready to paste into LinkedIn. Headline max 220 characters."
      : "- When done, give me the full revised resume, same section order, ready to paste into my document. Keep it to one page if it is one page now.",
    ""
  );

  if (grade.startHere?.length) {
    out.push("BIGGEST CHANGES (do these first):");
    grade.startHere.forEach((s, i) => {
      out.push(`${i + 1}. ${line(s.change)}`);
      if (s.before) out.push(`   Replace: "${line(s.before)}"`);
      out.push(`   With: ${line(s.after)}`);
    });
    out.push("");
  }

  if (li) {
    out.push("HEADLINE:");
    if (li.headline.keep) out.push(`${headlineClear(li) ? "KEEP" : "Current"}: "${line(li.headline.current)}"`);
    else {
      if (li.headline.current) out.push(`Current: "${line(li.headline.current)}" (${line(li.headline.problem)})`);
      li.headline.options.forEach((o) => out.push(`Option: ${line(o.text)}`));
      out.push("Pick the option that fits me best, or ask me.");
    }
    out.push("", "ABOUT (first ~265 characters, what shows before \"see more\"):");
    const a = li.aboutOpening;
    if (a.keep || !a.after) out.push(a.current ? `${aboutClear(li) ? "KEEP" : "Current"}: "${line(a.current)}"` : "No About yet.");
    else {
      if (a.current) out.push(`Current opening: "${line(a.current)}" (${line(a.problem)})`);
      out.push(`New opening: ${line(a.after)}`);
    }
    if (li.about) {
      out.push(`Rated as writing, not as a resume: ${ABOUT_TRAITS.map((t) => `${t.name} ${li.about![t.key].score}`).join(", ")}.`);
      ABOUT_TRAITS.forEach((t) => li.about![t.key].fix && out.push(`- ${t.name}: ${line(li.about![t.key].fix)}`));
    }
    if (aiHit(li.aiPercent ?? 0)) out.push(`About reads ${li.aiPercent}% AI-written. Rewrite it with me in my own words.`);
    out.push("My About should sound like me talking: why I do this work, in plain words. Ask me what drives me. No list of wins or numbers.");
    const missing = li.keywordMap?.filter((k) => !k.in.length).map((k) => k.term) ?? [];
    if (missing.length) out.push("", `SEARCH TERMS to work in naturally (only where true): ${missing.join(", ")}`);
    out.push("");
  }

  if (grade.rewrites.length) {
    out.push(li ? "EXPERIENCE LINE REWRITES:" : "BULLET REWRITES:");
    grade.rewrites.forEach((r) => {
      out.push(`- Replace: "${line(r.before)}"`, `  With: ${line(r.after)}`);
    });
    out.push("");
  }

  const fixes = (grade.craft?.checks ?? []).filter((c) => !c.info && c.status !== "good" && c.fix && !c.sameAs);
  if (fixes.length) {
    out.push("RULE CHECK FIXES:");
    fixes.forEach((c) => {
      out.push(`- ${c.label}: ${c.fix!.before ? `replace "${line(c.fix!.before)}" with ` : ""}${line(c.fix!.after)}`);
    });
    out.push("");
  }

  const cuts = openCuts(grade);
  if (cuts.length) {
    out.push("DELETE:");
    cuts.forEach((c) => out.push(`- "${line(c.text)}" (${line(c.reason)})`));
    out.push("");
  }

  const sections = grade.sections.filter((s) => s.score < 85);
  if (sections.length) {
    out.push("SECTION NOTES:");
    sections.forEach((s) => out.push(`- ${s.name} (${s.score}/100): ${line(s.fix)}`));
    out.push("");
  }

  out.push(
    `When it's done, I'll paste it back into Signal Trainer (${typeof window !== "undefined" ? window.location.origin : "signal-trainer"}) to re-grade.`,
    ""
  );

  const ask = agent ? "" : `Before you start, ask me to paste or attach my current ${what}.`;
  const profile = profileText && profileText.trim().length > 40 ? [`MY CURRENT ${what.toUpperCase()}:`, "<<<", profileText.trim(), ">>>"] : [];
  const full = [...out, ...(profile.length ? profile : [ask])].join("\n");
  // A chat link can only carry so much: past that, the AI asks for the profile instead.
  if (agent || full.length <= MAX_URL_PROMPT) return full;
  return [...out, ask].join("\n").slice(0, MAX_URL_PROMPT);
}

// Every ready-to-paste fix as plain text, once each: Start here first, then what it left out.
export function allFixes(grade: Grade): string {
  const flat = (s?: string) => (s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (title: string, before: string | undefined, after: string) => {
    const keys = [flat(before), flat(after)].filter(Boolean);
    if (!flat(after) || flat(before) === flat(after) || keys.some((k) => seen.has(k))) return;
    keys.forEach((k) => seen.add(k));
    out.push([`${out.length + 1}. ${line(title)}`, ...(before ? [`Before: ${line(before)}`] : []), `After: ${line(after)}`].join("\n"));
  };
  grade.startHere?.forEach((s) => add(s.change, s.before, s.after));
  if (grade.mode === "linkedin" && "headline" in grade) {
    const { headline: h, aboutOpening: a } = grade;
    if (!h.keep && h.options[0]) add("Headline", h.current, h.options[0].text);
    if (!a.keep && a.after) add("About opening", a.current, a.after);
  }
  grade.rewrites.forEach((r) => add("Rewrite", r.before, r.after));
  grade.craft?.checks.forEach((c) => !c.info && c.status !== "good" && c.fix && !c.sameAs && add(c.label, c.fix.before, c.fix.after));
  // A line a fix above already replaces needs no cut.
  openCuts(grade).forEach((c) => out.push(`${out.length + 1}. Cut\n${line(c.text)}`));
  return out.join("\n\n");
}

// Chat apps. Those with prefill take the prompt in the URL; the rest get it from the clipboard.
// Logos from svgl.app, in public/ai.
export const AI_APPS: { id: string; name: string; url: (q: string) => string; prefill: boolean }[] = [
  { id: "chatgpt", name: "ChatGPT", url: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "claude", name: "Claude", url: (q) => `https://claude.ai/new?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "copilot", name: "Copilot", url: (q) => `https://copilot.microsoft.com/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "perplexity", name: "Perplexity", url: (q) => `https://www.perplexity.ai/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "grok", name: "Grok", url: (q) => `https://grok.com/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "mistral", name: "Le Chat", url: (q) => `https://chat.mistral.ai/chat?q=${encodeURIComponent(q)}`, prefill: true },
];

// Past this, browsers and the apps start cutting the URL. The prompt goes on the clipboard instead.
export const MAX_URL_PROMPT = 6000;

export const FIXES_FILE = "/tmp/signal-trainer-fixes.md";
const ASK = `Read ${FIXES_FILE} and do what it says. Ask me for anything in [brackets].`;
// One paste: the command writes the fixes file itself, then starts the agent. No download.
// accent: the brand color for the tab (a CSS color or gradient).
export const CODE_AGENTS = [
  { id: "claude-code", name: "Claude Code", logo: "claude", accent: "#D97757", run: `claude "${ASK}"` },
  { id: "codex", name: "Codex", logo: "chatgpt", accent: "#10A37F", run: `codex "${ASK}"` },
  { id: "gemini-cli", name: "Gemini CLI", logo: "gemini", accent: "linear-gradient(90deg, #4285F4, #9B72CB)", run: `gemini -i "${ASK}"` },
  { id: "cursor", name: "Cursor", logo: "cursor", accent: "#26251E", run: `cursor-agent "${ASK}"` },
];

const b64 = (t: string) => {
  const bytes = new TextEncoder().encode(t);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};

// The full command to paste, and a short form to show.
export function agentCommand(run: string, fixes: string) {
  const data = b64(fixes);
  return {
    full: `echo '${data}' | base64 -d > ${FIXES_FILE} && ${run}`,
    shown: `echo '${data.slice(0, 10)}…' | base64 -d > ${FIXES_FILE} && ${run}`,
  };
}
