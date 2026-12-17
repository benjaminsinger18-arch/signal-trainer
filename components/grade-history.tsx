"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { gradesFor, type HistoryEntry } from "@/lib/history";
import type { Mode } from "@/lib/schema";

function when(iso: string, year = false) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, year ? { month: "short", day: "numeric", year: "numeric" } : { month: "short", day: "numeric" });
}

// Even columns, so the line meets the numeral in each one. Flat when every score matches.
function spark(scores: number[]) {
  const lo = Math.min(...scores);
  const hi = Math.max(...scores);
  const n = scores.length;
  return scores
    .map((s, i) => {
      const x = ((i + 0.5) / n) * 100;
      const y = hi === lo ? 16 : 3 + (1 - (s - lo) / (hi - lo)) * 26;
      return `${x},${y}`;
    })
    .join(" ");
}

// Past grades for this profile and target. One grade stays hidden: a strip needs a before.
export function GradeHistory({ mode, target, profile }: { mode: Mode; target: string; profile: string }) {
  const entries = gradesFor(mode, target, profile);
  const [on, setOn] = useState<number | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  if (entries.length < 2) return null;
  const picked = on !== null ? entries[on] : undefined;

  function pick(i: number, focus = false) {
    setOn(i);
    const el = refs.current[i];
    if (focus) el?.focus();
    el?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const key = e.key;
    if (key !== "ArrowRight" && key !== "ArrowLeft" && key !== "Home" && key !== "End" && key !== "Escape") return;
    e.preventDefault();
    if (key === "Escape") {
      setOn(null);
      return;
    }
    const next = key === "Home" ? 0 : key === "End" ? entries.length - 1 : key === "ArrowRight" ? Math.min(entries.length - 1, i + 1) : Math.max(0, i - 1);
    pick(next, true);
  }

  return (
    <div className="mt-2 rounded-md border border-border bg-white px-1 py-1 shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
      <div className="overflow-x-auto p-1 [scrollbar-width:thin]" role="group" aria-label="Past grades">
        <div className="relative flex w-max min-w-full">
          {entries.length >= 2 && (
            <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full text-pen/55">
              <polyline points={spark(entries.map((e) => e.score))} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          {entries.map((e, i) => (
            <Point
              key={`${e.at}-${i}`}
              entry={e}
              i={i}
              pressed={on === i}
              setRef={(el) => {
                refs.current[i] = el;
              }}
              onPick={() => pick(i)}
              onKey={onKey}
            />
          ))}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {picked && (
          <p className="flex items-baseline justify-center gap-2 border-t border-border px-1 pt-1">
            <span className="font-hand text-3xl font-bold leading-none text-pen">{Math.round(picked.score)}</span>
            {when(picked.at, true) && (
              <time dateTime={picked.at} className="text-xs text-muted-foreground">
                {when(picked.at, true)}
              </time>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

function Point({
  entry,
  i,
  pressed,
  setRef,
  onPick,
  onKey,
}: {
  entry: HistoryEntry;
  i: number;
  pressed: boolean;
  setRef: (el: HTMLButtonElement | null) => void;
  onPick: () => void;
  onKey: (e: KeyboardEvent<HTMLButtonElement>, i: number) => void;
}) {
  const score = Math.round(entry.score);
  const date = when(entry.at);
  const full = when(entry.at, true);
  return (
    <button
      type="button"
      ref={setRef}
      aria-pressed={pressed}
      aria-label={full ? `${score}, ${full}` : String(score)}
      onClick={onPick}
      onKeyDown={(e) => onKey(e, i)}
      className="flex min-h-11 min-w-[3.25rem] flex-1 basis-0 cursor-pointer flex-col items-center rounded-md hover:bg-black/[0.03]"
    >
      <span className="flex h-8 items-center">
        <span className={`bg-white px-0.5 font-hand text-[1.7rem] font-bold leading-none text-pen tabular-nums ${pressed ? "rounded-full px-1.5 ring-2 ring-pen" : ""}`}>
          {score}
        </span>
      </span>
      {date && <span className="mt-0.5 whitespace-nowrap text-xs leading-none text-muted-foreground">{date}</span>}
    </button>
  );
}
