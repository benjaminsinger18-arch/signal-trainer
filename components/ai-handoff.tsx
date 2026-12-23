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
  return <img src={`/ai/${id}.svg`} alt="" aria-hidden className="relative size-4 shrink-0 object-contain" />;
}

export function AiHandoff({ grade, target, profileText }: { grade: Grade; target: string; profileText?: string }) {
  const prompt = useMemo(() => buildAiPrompt(grade, target, profileText), [grade, target, profileText]);
  const agentPrompt = useMemo(() => buildAiPrompt(grade, target, profileText, true), [grade, target, profileText]);
  const [agent, setAgent] = useState(CODE_AGENTS[0].id);
  const cmd = useMemo(() => agentCommand(CODE_AGENTS.find((a) => a.id === agent)!.run, agentPrompt), [agent, agentPrompt]);

  return (
    <section className="space-y-6 border-t border-white/70 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
          <SectionMark icon={Sparkles} tone="bg-fuchsia-100 text-fuchsia-600" />
          Fix it with AI
        </h2>
      </div>

      {/* Chat apps: a full grid (6 apps: 2, 3 or 6 across), every app a real link. */}
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><MessageSquare className="size-4 text-fuchsia-600" aria-hidden /> Chat</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {AI_APPS.map((a) => (
            <a
              key={a.id}
              href={a.url(prompt)}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex min-h-10 min-w-0 items-center gap-2 rounded-xl border border-white/70 bg-white/55 px-3 text-sm font-medium transition-colors hover:bg-secondary"
            >
              <Logo id={a.id} />
              <span className="truncate">{a.name}</span>
              <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-px group-hover:translate-x-px" aria-hidden />
            </a>
          ))}
        </div>
      </div>

      {/* Coding agents: tabs on top, the command below. */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><Terminal className="size-4 text-fuchsia-600" aria-hidden /> Coding agent</p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/70 bg-white/55">
          <div role="tablist" aria-label="Coding agent" className="grid grid-cols-2 gap-1 border-b border-white/70 p-1.5 sm:grid-cols-4">
            {CODE_AGENTS.map((a) => {
              const on = a.id === agent;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setAgent(a.id)}
                  className={`relative inline-flex h-8 min-w-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-lg px-2 font-mono text-xs transition-colors ${on ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <span aria-hidden className={`absolute inset-0 transition-opacity ${on ? "opacity-15" : "opacity-0"}`} style={{ background: a.accent }} />
                  <Logo id={a.logo} />
                  <span className="relative truncate">{a.name}</span>
                  <span aria-hidden className={`absolute inset-x-0 bottom-0 h-0.5 transition-opacity ${on ? "opacity-100" : "opacity-40"}`} style={{ background: a.accent }} />
                </button>
              );
            })}
          </div>
          <div className="flex min-h-11 items-center gap-2 pl-3.5 pr-1.5">
            <code tabIndex={0} className="min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-[13px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
