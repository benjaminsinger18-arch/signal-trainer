"use client";

import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { CHECKS, CHECKS_WEIGHT, PILLARS, SKILLS_SHARE, VERIFIED_SHARE, checkShare, type Mode } from "@/lib/pillars";
import { MEASURED_SHARE } from "@/lib/measures";

// Categorical slots 1-5 of the dataviz reference palette (validated: CVD and normal-vision pass,
// contrast relief = every segment has a labeled row).
const INK = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"];

// Share of each pillar that AI judges; the rest is counted by rules.
function aiShare(mode: Mode, key: string) {
  if (mode === "resume") return 1 - MEASURED_SHARE;
  if (key === "findability") return 1 - SKILLS_SHARE;
  if (key === "credibility") return 1 - VERIFIED_SHARE;
  return 1;
}

function pct(n: number) {
  return `${Math.round(n * 10) / 10}%`;
}

function Tip({ text }: { text: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 hidden w-max max-w-72 rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-snug text-background shadow-md group-hover:block group-focus-visible:block"
    >
      {text}
    </span>
  );
}

function Tile({ label, value, ink }: { label: string; value: string; ink?: string }) {
  return (
    <div className="rounded-xl border border-border px-4 py-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {ink && <span className="size-2 rounded-full" style={{ background: ink }} aria-hidden />}
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
    </div>
  );
}

export function HowGraded({ mode }: { mode: Mode }) {
  const pillars = PILLARS[mode];
  const checks = CHECKS[mode].map((c) => ({ ...c, share: checkShare(mode, c) }));
  const pillarTotal = pillars.reduce((s, p) => s + p.weight, 0);
  const ai =
    pillars.reduce((s, p) => s + p.weight * aiShare(mode, p.key), 0) + checks.filter((c) => c.ai).reduce((s, c) => s + c.share, 0);
  const maxCheck = Math.max(...checks.map((c) => c.share));
  const ref = useRef<HTMLDetailsElement>(null);

  // On wide screens it floats over the page, so close it on an outside click or Escape.
  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details ref={ref} id="how" className="group/how relative rounded-2xl border border-border bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold tracking-tight">How {mode === "linkedin" ? "a LinkedIn" : "a resume"} is graded</span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open/how:rotate-180" aria-hidden />
      </summary>

      <div className="space-y-4 border-t border-border px-5 pb-6 pt-5 sm:px-6 lg:absolute lg:right-0 lg:top-full lg:z-30 lg:mt-2 lg:max-h-[80vh] lg:w-[min(760px,80vw)] lg:overflow-y-auto lg:rounded-2xl lg:border lg:bg-card lg:shadow-[0_12px_40px_rgba(16,24,40,0.14)]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile label="Pillars" value={pct(pillarTotal)} />
          <Tile label="Checks" value={pct(CHECKS_WEIGHT)} />
          <Tile label="AI" value={pct(ai)} />
          <Tile label="Rules" value={pct(100 - ai)} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-border p-4">
            <h3 className="flex items-baseline justify-between text-sm font-semibold">
              Pillars <span className="tabular-nums text-muted-foreground">{pct(pillarTotal)}</span>
            </h3>
            <div className="mt-3 flex h-2.5 gap-0.5" aria-hidden>
              {pillars.map((p, i) => (
                <span key={p.key} className="rounded-[4px]" style={{ flex: p.weight, background: INK[i] }} />
              ))}
            </div>
            <ul className="mt-3 divide-y divide-border text-sm">
              {pillars.map((p, i) => {
                const a = aiShare(mode, p.key);
                return (
                  <li key={p.key} tabIndex={0} className="group relative flex items-center gap-2 py-2 outline-none">
                    <Tip text={p.short} />
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: INK[i] }} aria-hidden />
                    <span className="font-medium">{p.name}</span>
                    {a < 1 && (
                      <span className="text-xs tabular-nums text-muted-foreground">
                        AI {pct(p.weight * a)} · Rules {pct(p.weight * (1 - a))}
                      </span>
                    )}
                    <span className="ml-auto tabular-nums">{pct(p.weight)}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-xl border border-border p-4">
            <h3 className="flex items-baseline justify-between text-sm font-semibold">
              Checks <span className="tabular-nums text-muted-foreground">{pct(CHECKS_WEIGHT)}</span>
            </h3>
            <ul className="mt-3 space-y-1 text-sm">
              {checks.map((c) => (
                <li key={c.label} tabIndex={0} className="group relative flex items-center gap-3 rounded-md py-1 outline-none hover:bg-secondary/60">
                  <Tip text={c.what} />
                  <span className="w-32 shrink-0 whitespace-nowrap">
                    {c.label}
                    {c.ai && <span className="ml-1 text-xs text-muted-foreground">AI</span>}
                  </span>
                  <span className="h-2 flex-1" aria-hidden>
                    <span
                      className={`block h-full rounded-[4px] ${c.penalty ? "bg-pen" : "bg-foreground/70"}`}
                      style={{ width: `${(c.share / maxCheck) * 100}%` }}
                    />
                  </span>
                  <span className={`w-12 shrink-0 text-right tabular-nums ${c.penalty ? "text-pen" : ""}`}>
                    {c.penalty ? "−" : ""}
                    {pct(c.share)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <p className="text-[11px] text-muted-foreground">Data: Extern · BLS · O*NET 31.0 (USDOL/ETA, CC BY 4.0) · model resumes</p>
      </div>
    </details>
  );
}
