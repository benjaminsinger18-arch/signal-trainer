"use client";

// Layout after "Open In Chat" (8starlabs, https://21st.dev/@8starlabs/components/open-in-chat) for the
// app row and chatcn's "Snippet" (https://21st.dev/@aadixc0de/components/snippet) for the agent command,
// rebuilt with the site's own tokens and no new dependencies.

import { useMemo, useState } from "react";
import { ArrowUpRight, MessageSquare, Sparkles, Terminal } from "lucide-react";
import { SectionMark } from "./results";
import { CopyButton } from "./copy-button";
import type { Grade } from "@/lib/schema";
import { AI_APPS, CODE_AGENTS, agentCommand, buildAiPrompt } from "@/lib/ai-prompt";

function Logo({ id }: { id: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/ai/${id}.svg`} alt="" aria-hidden className="size-4 shrink-0 object-contain" />;
}

export function AiHandoff({ grade, target, profileText }: { grade: Grade; target: string; profileText?: string }) {
  const prompt = useMemo(() => buildAiPrompt(grade, target, profileText), [grade, target, profileText]);
  const agentPrompt = useMemo(() => buildAiPrompt(grade, target, profileText, true), [grade, target, profileText]);
  const [agent, setAgent] = useState(CODE_AGENTS[0].id);
  const cmd = useMemo(() => agentCommand(CODE_AGENTS.find((a) => a.id === agent)!.run, agentPrompt), [agent, agentPrompt]);

  return (
    <section className="space-y-6 border-t border-border pt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
          <SectionMark icon={Sparkles} tone="bg-fuchsia-100 text-fuchsia-600" />
          Fix it with AI
        </h2>
      </div>

      {/* Chat apps: one quiet bar, every app a real link. */}
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><MessageSquare className="size-4 text-fuchsia-600" aria-hidden /> Chat</p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-stretch overflow-hidden rounded-lg border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
            {AI_APPS.map((a, i) => (
              <a
                key={a.id}
                href={a.url(prompt)}
                target="_blank"
                rel="noopener noreferrer"
                className={`group inline-flex min-h-10 items-center gap-2 px-3.5 text-sm font-medium transition-colors hover:bg-secondary ${i ? "border-l border-border" : ""}`}
              >
                <Logo id={a.id} />
                {a.name}
                <ArrowUpRight className="size-3.5 text-muted-foreground transition-transform group-hover:-translate-y-px group-hover:translate-x-px" aria-hidden />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Coding agents: tabs on top, the command below. */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><Terminal className="size-4 text-fuchsia-600" aria-hidden /> Coding agent</p>
        </div>
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
          <div role="tablist" aria-label="Coding agent" className="flex h-9 items-center gap-0.5 overflow-x-auto overflow-y-hidden border-b border-border px-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CODE_AGENTS.map((a) => {
              const on = a.id === agent;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setAgent(a.id)}
                  className={`relative inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 font-mono text-xs transition-colors ${on ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <span className={on ? "" : "opacity-60 grayscale"}>
                    <Logo id={a.logo} />
                  </span>
                  {a.name}
                  {on && <span aria-hidden className="absolute inset-x-2 -bottom-1 h-px bg-foreground" />}
                </button>
              );
            })}
          </div>
          <div className="flex min-h-11 items-center gap-2 pl-3.5 pr-1.5">
            <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-[13px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="select-none text-muted-foreground">$ </span>
              {cmd.shown}
            </code>
            <CopyButton text={cmd.full} />
          </div>
        </div>
      </div>

    </section>
  );
}
