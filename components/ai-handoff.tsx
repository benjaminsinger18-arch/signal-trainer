"use client";

import { useMemo, useState } from "react";
import { Bot, Download, ExternalLink } from "lucide-react";
import { CopyButton } from "./copy-button";
import type { Grade } from "@/lib/schema";
import { AI_APPS, MAX_URL_PROMPT, buildAiPrompt } from "@/lib/ai-prompt";

// Hands every change on this page to the user's own AI, so it does the editing.
export function AiHandoff({ grade, target, profileText }: { grade: Grade; target: string; profileText?: string }) {
  const prompt = useMemo(() => buildAiPrompt(grade, target, profileText), [grade, target, profileText]);
  const [note, setNote] = useState<string | null>(null);
  const what = grade.mode === "linkedin" ? "LinkedIn" : "resume";

  function open(app: (typeof AI_APPS)[number]) {
    navigator.clipboard?.writeText(prompt).catch(() => {});
    if (prompt.length <= MAX_URL_PROMPT) {
      window.open(app.url(prompt), "_blank", "noopener,noreferrer");
      setNote(`Opened ${app.name} with the prompt filled in. Press send.`);
    } else {
      window.open(app.url(""), "_blank", "noopener,noreferrer");
      setNote(`The prompt is long, so it's on your clipboard. In ${app.name}, paste (Cmd+V) and send.`);
    }
  }

  function download() {
    const blob = new Blob([prompt], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `signal-check-${grade.mode}-fixes.md`;
    a.click();
    URL.revokeObjectURL(a.href);
    setNote("Saved. Attach the file to any AI chat and say “make these changes”.");
  }

  const btn =
    "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium transition-colors hover:bg-secondary";

  return (
    <section className="space-y-4 rounded-xl border-2 border-pass/50 bg-pass/5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-pass text-white">
          <Bot className="size-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Let your AI make the changes</h2>
          <p className="text-sm text-muted-foreground">
            One prompt with every fix on this page{profileText ? ` and your ${what}` : ""}. Your AI rewrites it, asks you for the [bracketed] numbers, and
            hands back a {what === "LinkedIn" ? "section-by-section profile" : "finished resume"} to paste in. Then grade it again.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {AI_APPS.map((a) => (
          <button key={a.id} type="button" onClick={() => open(a)} className={`${btn} border-foreground bg-foreground text-background hover:bg-foreground/90`}>
            Open in {a.name} <ExternalLink className="size-3.5" aria-hidden />
          </button>
        ))}
        <button type="button" onClick={download} className={btn}>
          <Download className="size-4" aria-hidden /> Download for any AI
        </button>
        <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          or copy the prompt <CopyButton text={prompt} />
        </span>
      </div>
      {note && <p className="text-sm font-medium text-pass">{note}</p>}
      {!profileText && (
        <p className="text-xs text-muted-foreground">You uploaded a PDF, so attach it in the chat too. The prompt tells your AI to wait for it.</p>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">See the prompt</summary>
        <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-md bg-card p-3 text-xs leading-relaxed">{prompt}</pre>
      </details>
    </section>
  );
}
