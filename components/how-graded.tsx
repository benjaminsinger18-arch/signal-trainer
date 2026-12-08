"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { CHECKS, CHECKS_WEIGHT, PILLARS, checkShare, type Mode } from "@/lib/pillars";
// Categorical slots 1-5 of the dataviz reference palette (validated; every slice has a labeled row).
const INK: Record<string, string> = Object.fromEntries(
  [...PILLARS.resume, ...PILLARS.linkedin].map((p, i) => [p.key, ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"][i % 5]])
);

// One slice of the grade: a pillar or a rule check.
type Slice = { id: string; name: string; share: number; color: string };

const C = 120; // center
const R_OUT = 104;
const R_IN = 66;
const POP = 7; // how far a hovered slice moves out

function pct(n: number) {
  return `${Math.round(n * 10) / 10}%`;
}

function point(r: number, a: number) {
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
}

function arc(a0: number, a1: number, ro: number, ri: number) {
  const big = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = point(ro, a0);
  const [x1, y1] = point(ro, a1);
  const [x2, y2] = point(ri, a1);
  const [x3, y3] = point(ri, a0);
  return `M${x0} ${y0}A${ro} ${ro} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${ri} ${ri} 0 ${big} 0 ${x3} ${y3}Z`;
}

function Tip({ text }: { text: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute inset-x-0 bottom-full z-10 mb-1 hidden rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-snug text-background shadow-md group-hover:block group-focus-visible:block"
    >
      {text}
    </span>
  );
}

export function HowGraded({ mode }: { mode: Mode }) {
  const [active, setActive] = useState<string | null>(null);
  const ref = useRef<HTMLDetailsElement>(null);

  const pillars = PILLARS[mode];
  const checks = CHECKS[mode].map((c) => ({ ...c, share: checkShare(mode, c) }));
  const slices: Slice[] = [
    ...pillars.map((p) => ({ id: p.key, name: p.name, share: p.weight, color: INK[p.key] })),
    ...checks
      .filter((c) => !c.penalty)
      .map((c, i) => ({
        id: c.label,
        name: c.label,
        share: c.share,
        // One hue for all checks, two alternating steps so neighbors stay apart.
        color: `color-mix(in oklab, var(--foreground) ${i % 2 ? 38 : 58}%, var(--card))`,
      })),
  ];
  const pillarTotal = pillars.reduce((s, p) => s + p.weight, 0);

  // Angles, clockwise from 12 o'clock.
  let at = 0;
  const placed = slices.map((s) => {
    const a0 = at;
    at += (s.share / 100) * 2 * Math.PI;
    return { ...s, a0, a1: at };
  });
  const checksStart = (pillarTotal / 100) * 2 * Math.PI;
  const shown = placed.find((s) => s.id === active);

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

  const hover = (id: string) => ({
    onMouseEnter: () => setActive(id),
    onMouseLeave: () => setActive(null),
    onFocus: () => setActive(id),
    onBlur: () => setActive(null),
  });

  const row = (id: string, name: string, tip: string, swatch: React.ReactNode, value: string, red = false) => (
    <li
      key={id}
      tabIndex={0}
      {...hover(id)}
      className={`group relative flex items-center gap-2 rounded-md px-1.5 py-1 outline-none transition-colors ${active === id ? "bg-secondary" : ""}`}
    >
      <Tip text={tip} />
      {swatch}
      <span className="truncate">{name}</span>
      <span className={`ml-auto shrink-0 pl-2 tabular-nums ${red ? "text-pen" : ""}`}>{value}</span>
    </li>
  );

  return (
    <details ref={ref} id="how" className="group/how relative rounded-2xl border border-border bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold tracking-tight">How {mode === "linkedin" ? "a LinkedIn" : "a resume"} is graded</span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open/how:rotate-180" aria-hidden />
      </summary>

      <div className="space-y-5 border-t border-border px-5 pb-6 pt-5 sm:px-6 lg:absolute lg:right-0 lg:top-full lg:z-30 lg:mt-2 lg:max-h-[85vh] lg:w-[min(760px,80vw)] lg:overflow-y-auto lg:rounded-2xl lg:border lg:bg-card lg:shadow-[0_12px_40px_rgba(16,24,40,0.14)]">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <svg
            viewBox="0 0 240 240"
            className="size-72 shrink-0 overflow-visible"
            role="img"
            aria-label={`Pillars ${pct(pillarTotal)}, checks ${pct(CHECKS_WEIGHT)}`}
          >
            {placed.map((s) => {
              const mid = (s.a0 + s.a1) / 2;
              const on = active === s.id;
              return (
                <motion.path
                  key={s.id}
                  d={arc(s.a0, s.a1, R_OUT, R_IN)}
                  fill={s.color}
                  stroke="var(--card)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  initial={false}
                  animate={{ x: on ? POP * Math.sin(mid) : 0, y: on ? -POP * Math.cos(mid) : 0, opacity: active && !on ? 0.35 : 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  onMouseEnter={() => setActive(s.id)}
                  onMouseLeave={() => setActive(null)}
                  className="cursor-pointer"
                />
              );
            })}
            {/* Bracket over the checks block, so the 20% reads as one piece. */}
            <path d={arc(checksStart + 0.015, 2 * Math.PI - 0.015, R_OUT + 13, R_OUT + 10)} fill="var(--foreground)" opacity={0.45} />
            <text x={C} y={C - 10} textAnchor="middle" className="fill-muted-foreground text-[12px]">
              {shown ? shown.name : "Grade"}
            </text>
            <text x={C} y={C + 20} textAnchor="middle" className="fill-foreground text-[30px] font-semibold tabular-nums">
              {shown ? pct(shown.share) : "100%"}
            </text>
          </svg>

          <div className="w-full min-w-0 flex-1">
            <h3 className="mb-1 flex items-baseline justify-between px-1.5 text-sm font-semibold">
              Pillars <span className="tabular-nums text-muted-foreground">{pct(pillarTotal)}</span>
            </h3>
            <ul className="text-sm">
              {pillars.map((p) => {
                return row(p.key, p.name, p.short, <span className="size-2.5 shrink-0 rounded-full" style={{ background: INK[p.key] }} aria-hidden />, pct(p.weight));
              })}
            </ul>
          </div>
        </div>

        <div>
          <h3 className="mb-1 flex items-baseline justify-between px-1.5 text-sm font-semibold">
            Checks <span className="tabular-nums text-muted-foreground">{pct(CHECKS_WEIGHT)}</span>
          </h3>
          <ul className="grid gap-x-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {checks.map((c) =>
              row(
                c.label,
                c.label,
                c.what,
                <span
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ background: c.penalty ? "var(--pen)" : placed.find((x) => x.id === c.label)?.color }}
                  aria-hidden
                />,
                `${c.penalty ? "−" : ""}${pct(c.share)}`,
                c.penalty
              )
            )}
          </ul>
        </div>
      </div>
    </details>
  );
}
