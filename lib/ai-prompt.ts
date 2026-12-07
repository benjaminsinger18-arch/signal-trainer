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
    `Signal Check graded it ${grade.overall.score}/100 (${grade.overall.grade}). Verdict: ${line(grade.overall.verdict)}`,
    "",
    "Apply the changes below. Rules:",
    "- Use my real facts only. Never invent employers, titles, dates, tools or numbers.",
    "- Anything in [brackets] is a number or detail only I know. Before you finish, ask me for each one in a single short list, then fill them in.",
    "- Keep lines marked KEEP exactly as they are.",
    "- Keep my voice: short, concrete, no buzzwords.",
    ...(agent
      ? [
          li
            ? "- You're running in a folder on my computer. Write the finished profile to linkedin-updates.md, one block per LinkedIn section, ready to paste."
            : "- You're running in a folder on my computer. Find my resume file here (.docx, .md, .tex, .txt or similar). Save a backup copy first, then edit it in place and keep its formatting. If it's a PDF, write the revised text to resume-revised.md instead.",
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
    if (li.headline.keep) out.push(`KEEP: "${line(li.headline.current)}"`);
    else {
      if (li.headline.current) out.push(`Current: "${line(li.headline.current)}" (${line(li.headline.problem)})`);
      li.headline.options.forEach((o) => out.push(`Option: ${line(o.text)}`));
      out.push("Pick the option that fits me best, or ask me.");
    }
    out.push("", "ABOUT (first ~265 characters, what shows before \"see more\"):");
    const a = li.aboutOpening;
    if (a.keep || !a.after) out.push(a.current ? `KEEP: "${line(a.current)}"` : "No About yet.");
    else {
      if (a.current) out.push(`Current opening: "${line(a.current)}" (${line(a.problem)})`);
      out.push(`New opening: ${line(a.after)}`);
    }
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

  if (grade.cut.length) {
    out.push("DELETE:");
    grade.cut.forEach((c) => out.push(`- "${line(c.text)}" (${line(c.reason)})`));
    out.push("");
  }

  const sections = grade.sections.filter((s) => s.score < 85);
  if (sections.length) {
    out.push("SECTION NOTES:");
    sections.forEach((s) => out.push(`- ${s.name} (${s.score}/100): ${line(s.fix)}`));
    out.push("");
  }

  out.push(
    `When it's done, I'll paste it back into Signal Check (${typeof window !== "undefined" ? window.location.origin : "signal-check"}) to re-grade.`,
    ""
  );

  if (profileText && profileText.trim().length > 40) {
    out.push(`MY CURRENT ${what.toUpperCase()}:`, "<<<", profileText.trim(), ">>>");
  } else {
    out.push(agent ? `My current ${what} is the file in this folder.` : `I'll attach my current ${what} next. Wait for it before you start.`);
  }

  return out.join("\n");
}

// Chat apps. Those with prefill take the prompt in the URL; the rest get it from the clipboard.
export const AI_APPS: { id: string; name: string; url: (q: string) => string; prefill: boolean }[] = [
  { id: "chatgpt", name: "ChatGPT", url: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "claude", name: "Claude", url: (q) => `https://claude.ai/new?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "gemini", name: "Gemini", url: () => "https://gemini.google.com/app", prefill: false },
  { id: "copilot", name: "Copilot", url: (q) => `https://copilot.microsoft.com/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "perplexity", name: "Perplexity", url: (q) => `https://www.perplexity.ai/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "grok", name: "Grok", url: (q) => `https://grok.com/?q=${encodeURIComponent(q)}`, prefill: true },
  { id: "lechat", name: "Le Chat", url: (q) => `https://chat.mistral.ai/chat?q=${encodeURIComponent(q)}`, prefill: true },
];

// Past this, browsers and the apps start cutting the URL. The prompt goes on the clipboard instead.
export const MAX_URL_PROMPT = 6000;

export const FIXES_FILE = "signal-check-fixes.md";
const ASK = `Read ${FIXES_FILE} in this folder and do what it says. Ask me for anything in [brackets].`;
// Coding agents run in a folder: download the fixes file there, then run one command.
export const CODE_AGENTS = [
  { id: "claude-code", name: "Claude Code", cmd: `claude "${ASK}"` },
  { id: "codex", name: "Codex", cmd: `codex "${ASK}"` },
  { id: "gemini-cli", name: "Gemini CLI", cmd: `gemini -i "${ASK}"` },
  { id: "cursor", name: "Cursor", cmd: `cursor-agent "${ASK}"` },
];
