"use client";

import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { CHECKS, CHECKS_WEIGHT, PILLARS, checkShare, type Mode } from "@/lib/pillars";
import { MEASURED_SHARE } from "@/lib/measures";
import { EXEMPLAR_SOURCES } from "@/lib/exemplars";

// What each score means, for whichever tab is open. Collapsed until asked for.
const INTRO: Record<Mode, string> = {
  resume: "Signal = what you did. Intelligence = what you can do. Recruiters read both, separately.",
  linkedin:
    "A LinkedIn isn't a resume. Recruiters search it, and most visitors only read the headline and the top of About. So it gets its own grade.",
};

const NOTE: Record<Mode, string> = {
  resume: "Counted by rules, not AI. Same resume, same count, every time.",
  linkedin:
    "Counted by rules, not AI, except Photo and Banner: AI rates those from the images the bookmarklet grabs or a screenshot you add. Anything your text doesn't show (a PDF has no posts or connections) is left out, and the rest scale up.",
};

function pct(n: number) {
  return `${n < 1 ? n.toFixed(1) : Math.round(n * 10) / 10}%`;
}

export function HowGraded({ mode }: { mode: Mode }) {
  const checks = CHECKS[mode];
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
    <details ref={ref} id="how" className="group relative rounded-2xl border border-border bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold tracking-tight">How {mode === "linkedin" ? "a LinkedIn" : "a resume"} is graded</span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>

      <div className="space-y-8 border-t border-border px-5 pb-6 pt-5 sm:px-6 lg:absolute lg:right-0 lg:top-full lg:z-30 lg:mt-2 lg:max-h-[75vh] lg:w-[min(760px,80vw)] lg:overflow-y-auto lg:rounded-2xl lg:border lg:bg-card lg:shadow-[0_12px_40px_rgba(16,24,40,0.14)]">
        <p className="text-muted-foreground">{INTRO[mode]}</p>
        <p className="text-muted-foreground">High bar. Lines that clear it are marked Keep. No rewrites for the sake of it.</p>

        <p className="text-xs text-muted-foreground">
          Benchmark and search terms use public data: who got the job (Extern intern profile studies), how competitive each city is (U.S. Bureau of Labor
          Statistics, May 2025), real titles and tools (O*NET 31.0 by USDOL/ETA, CC BY 4.0), and resume structure measured from public model resumes ({EXEMPLAR_SOURCES.join(", ")}).
        </p>

        <table className="w-full text-sm">
          <caption className="pb-2 text-left">
            <span className="font-semibold">{mode === "resume" ? "Pillars" : "Judged by AI"} · {100 - CHECKS_WEIGHT}%</span>
            {mode === "resume" && (
              <span className="block text-muted-foreground">
                Each pillar is {Math.round((1 - MEASURED_SHARE) * 100)}% AI judgment and {Math.round(MEASURED_SHARE * 100)}% counted by rules: bullets with
                numbers, ownership verbs, things you started, GPA and honors. Only work bullets are counted, never Education or Skills lines. Under 6 readable bullets, the counted share shrinks to 0 and AI judges alone.
              </span>
            )}
          </caption>
          <tbody className="divide-y divide-border">
            {PILLARS[mode].map((p) => (
              <tr key={p.key}>
                <th scope="row" className="w-32 py-2.5 pr-3 text-left align-top font-medium">
                  {p.name}
                </th>
                <td className="py-2.5 pr-3 align-top leading-relaxed">{p.what}</td>
                <td className="w-14 py-2.5 text-right align-top tabular-nums text-muted-foreground">{p.weight}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table className="w-full text-sm">
          <caption className="pb-2 text-left">
            <span className="font-semibold">Rule checks · {CHECKS_WEIGHT}%</span>
            <span className="block text-muted-foreground">{NOTE[mode]}</span>
          </caption>
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-normal">Check</th>
              <th className="py-2 pr-3 font-normal">What it looks at</th>
              <th className="py-2 text-right font-normal">Of grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {checks.map((c) => (
              <tr key={c.label}>
                <th scope="row" className="w-32 py-2.5 pr-3 text-left align-top font-medium">
                  {c.label}
                </th>
                <td className="py-2.5 pr-3 align-top leading-relaxed">{c.what}</td>
                <td className={`w-14 py-2.5 text-right align-top tabular-nums ${c.penalty ? "text-pen" : "text-muted-foreground"}`}>
                  {c.penalty ? "−" : ""}
                  {pct(checkShare(mode, c))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
