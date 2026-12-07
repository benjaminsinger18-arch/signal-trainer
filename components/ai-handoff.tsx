"use client";

import { useMemo, useState } from "react";
import { Bot, Download, ExternalLink, Terminal } from "lucide-react";
import { CopyButton } from "./copy-button";
import type { Grade } from "@/lib/schema";
import { AI_APPS, CODE_AGENTS, FIXES_FILE, MAX_URL_PROMPT, buildAiPrompt } from "@/lib/ai-prompt";

// Hands every change on this page to the user's own AI, so it does the editing.
export function AiHandoff({ grade, target, profileText }: { grade: Grade; target: string; profileText?: string }) {
  const prompt = useMemo(() => buildAiPrompt(grade, target, profileText), [grade, target, profileText]);
  const agentPrompt = useMemo(() => buildAiPrompt(grade, target, profileText, true), [grade, target, profileText]);
  const [note, setNote] = useState<string | null>(null);
  const [agent, setAgent] = useState<string>(CODE_AGENTS[0].id);
  const cmd = CODE_AGENTS.find((a) => a.id === agent)!.cmd;
  const fits = prompt.length <= MAX_URL_PROMPT;

  // Real links open the new tab (window.open from a click can be blocked); the click also copies.
  function opened(app: (typeof AI_APPS)[number]) {
    navigator.clipboard?.writeText(prompt).catch(() => {});
    setNote(
      app.prefill && fits
        ? `Opened ${app.name} with the prompt filled in. Press send.`
        : `Prompt copied. In ${app.name}, paste (Cmd+V) and send.`
    );
  }

  function download() {
    const blob = new Blob([agentPrompt], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = FIXES_FILE;
    a.click();
    URL.revokeObjectURL(a.href);
    setNote(`Saved ${FIXES_FILE}. Move it into the folder with your ${grade.mode === "linkedin" ? "notes" : "resume file"}, then run the command there.`);
  }

  const link =
    "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-foreground px-3.5 text-sm font-medium text-background transition-opacity hover:opacity-90";
  const ghost =
    "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-3.5 text-sm font-medium transition-colors hover:bg-secondary";

  return (
    <section className="space-y-5 rounded-xl border-2 border-pass/50 bg-pass/5 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-pass text-white">
          <Bot className="size-5" aria-hidden />
        </span>
        <h2 className="text-xl font-semibold tracking-tight">Let your AI make the changes</h2>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Open in</p>
        <div className="flex flex-wrap items-center gap-2">
          {AI_APPS.map((a) => (
            <a
              key={a.id}
              href={a.url(a.prefill && fits ? prompt : "")}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => opened(a)}
              className={link}
            >
              {a.name} <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ))}
          <span className="inline-flex items-center gap-2 pl-1 text-sm text-muted-foreground">
            or <CopyButton text={prompt} />
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Terminal className="size-4" aria-hidden /> Coding agent
        </p>
        <div className="flex flex-wrap gap-1.5">
          {CODE_AGENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAgent(a.id)}
              className={`min-h-8 cursor-pointer rounded-md border px-2.5 text-[13px] transition-colors ${
                agent === a.id ? "border-foreground bg-foreground text-background" : "border-border hover:bg-secondary"
              }`}
            >
              {a.name}
            </button>
          ))}
        </div>
        <ol className="space-y-2 text-sm">
          <li className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-pass">1.</span>
            <button type="button" onClick={download} className={ghost}>
              <Download className="size-4" aria-hidden /> Download {FIXES_FILE}
            </button>
            <span className="text-muted-foreground">into the folder with your {grade.mode === "linkedin" ? "notes" : "resume"}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-2 font-semibold text-pass">2.</span>
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md bg-foreground px-3 py-2">
              <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-background">{cmd}</code>
              <CopyButton text={cmd} />
            </div>
          </li>
        </ol>
      </div>

      {note && <p className="text-sm font-medium text-pass">{note}</p>}
      {!profileText && <p className="text-xs text-muted-foreground">You uploaded a PDF, so attach it in the chat too.</p>}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">See the prompt</summary>
        <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-md bg-card p-3 text-xs leading-relaxed">{prompt}</pre>
      </details>
    </section>
  );
}
