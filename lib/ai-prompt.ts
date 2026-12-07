import type { Grade } from "./schema";

// One prompt that hands the grade to any chat AI (ChatGPT, Claude, Gemini, Copilot) so it can make the edits.
// Plain text on purpose: it works pasted into a chat box, attached as a file, or sent as a link.

const line = (s: string) => s.replace(/\s+/g, " ").trim();

export function buildAiPrompt(grade: Grade, target: string, profileText?: string): string {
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
    out.push(`I'll attach my current ${what} next. Wait for it before you start.`);
  }

  return out.join("\n");
}

// Chat apps that take a prefilled prompt in the URL. Long prompts go by clipboard instead.
export const AI_APPS = [
  { id: "chatgpt", name: "ChatGPT", url: (q: string) => `https://chatgpt.com/?q=${encodeURIComponent(q)}` },
  { id: "claude", name: "Claude", url: (q: string) => `https://claude.ai/new?q=${encodeURIComponent(q)}` },
] as const;

// Past this, browsers and the apps start cutting the URL. The prompt goes on the clipboard instead.
export const MAX_URL_PROMPT = 6000;
