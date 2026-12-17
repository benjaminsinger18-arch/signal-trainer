"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { TextShimmer } from "./text-shimmer";
import type { Mode } from "@/lib/pillars";

// The server's stages, in order. Steps advance on a timer: these are estimates of
// where a run is, not live reports from the server.
function stepsFor(mode: Mode, focus: "full" | "target", pdf: boolean) {
  if (focus === "target") return ["Re-reading for the new target", "Writing new fixes"];
  return mode === "linkedin"
    ? ["Reading your profile", "Checking headline and About", "Searching like a recruiter", "Grading 5 pillars", "Writing your fixes"]
    : ["Reading your resume", "Counting verbs and numbers", ...(pdf ? ["Measuring blank space"] : []), "Grading 5 pillars", "Writing your fixes"];
}

// Typical run length in seconds, from live timings.
const EXPECTED: Record<Mode, number> = { resume: 10, linkedin: 14 };

export function GradingProgress({
  mode,
  focus,
  pdf,
  done,
}: {
  mode: Mode;
  focus: "full" | "target";
  pdf: boolean;
  done: boolean;
}) {
  const reduced = useReducedMotion();
  const steps = stepsFor(mode, focus, pdf);
  const expected = focus === "target" ? EXPECTED[mode] * 0.8 : EXPECTED[mode];
  const [t, setT] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setT((Date.now() - start) / 1000), 100);
    return () => clearInterval(id);
  }, []);

  // Eases toward 95% so it never stalls and never claims to be finished early.
  const pct = done ? 100 : 95 * (1 - Math.exp(-t / (expected * 0.55)));
  // Near the 95% stop, while the run is still going.
  const stalled = !done && pct >= 90 && reduced === false;
  // Each step owns an equal slice of the first 85% of the expected time; the last one waits for the answer.
  const current = done ? steps.length : Math.min(steps.length - 1, Math.floor((t / (expected * 0.85)) * (steps.length - 1)));

  return (
    <div className="space-y-4" aria-live="polite">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{done ? "Done" : "Grading"}</span>
        <span className="tabular-nums text-muted-foreground">{Math.floor(t)}s</span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label="Grading progress"
      >
        <div className="relative h-full overflow-hidden rounded-full bg-pen transition-[width] duration-200 ease-linear" style={{ width: `${pct}%` }}>
          {stalled && <span aria-hidden className="grade-stripe pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/40" />}
        </div>
      </div>
      <ol className="space-y-2 text-sm">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "now" : "next";
          return (
            <li key={s} className="flex items-center gap-2.5">
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                  state === "done" ? "border-pass bg-pass text-background" : state === "now" ? "border-foreground" : "border-border"
                }`}
                aria-hidden
              >
                {state === "done" ? <Check className="size-3" strokeWidth={3} /> : state === "now" && <span className="size-1.5 animate-pulse rounded-full bg-foreground" />}
              </span>
              {state === "now" && !reduced ? (
                <TextShimmer className="font-medium">{s}</TextShimmer>
              ) : (
                <span className={state === "next" ? "text-muted-foreground" : state === "now" ? "font-medium" : ""}>{s}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
