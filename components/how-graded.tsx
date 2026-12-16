"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { CHECKS, PILLARS, TENURE_CAP, TENURE_YEARS, checkShare, checksWeight, type Mode } from "@/lib/pillars";
import { roundToTotal } from "@/lib/round100";
import { GradingGuide } from "@/components/grading-guide";

// The app's pillar inks (same as the LinkedIn steps and the redesign's lib/ink.ts).
const INK: Record<string, string> = {
  signal: "#2e6be6", findability: "#2e6be6",
  agency: "#00927e", hook: "#00927e",
  ownership: "#7a4fe0", proof: "#7a4fe0",
  intelligence: "#c77a0a", credibility: "#c77a0a",
  presentation: "#d6407f", story: "#d6407f",
};

// Checks get their own olive family, far from every pillar ink (the old check
// greens sat next to Hook's teal). Dark and light alternate so neighbors stay apart.
const CHECK_INK = [
  "#4d5b16", "#8a9a3a", "#55641a", "#8c9c33", "#58681e", "#93a53a", "#5f6e1f", "#9fae45",
  "#667524", "#a9b84f", "#6b7a24", "#adbb5c", "#738331", "#b8c46a", "#7f8f2c", "#c3cc7e",
];

// One part of the grade: a pillar or a rule check. To add a part, push one more
// Item into `parts` below; rounding, slices and rows follow.
type Item = { id: string; name: string; tip: string; share: number; color: string };

const C = 120; // center
const R_OUT = 104;
const R_IN = 66;

function pct(n: number) {
  return `${n}%`;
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

// Right-column rows anchor the tip on the right so it stays inside the panel.
function Tip({ text, right }: { text: string; right: boolean }) {
  return (
    <span
      role="tooltip"
      className={`pointer-events-none absolute left-0 top-full z-20 mt-1 hidden w-64 max-w-full sm:max-w-[80vw] ${right ? "sm:left-auto sm:right-0" : ""} rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-snug text-background shadow-md group-hover:block group-focus-visible:block`}
    >
      {text}
    </span>
  );
}

// Realistic ceilings by level: the tenure cap is a hard rule (lib/pillars.ts); the rest are the
// grader's score bands (lib/prompts.ts).
const CAPS = [
  ["No work experience", "55"],
  [`Under ${TENURE_YEARS} years in the target job, not elite`, String(TENURE_CAP)],
  ["Experienced, below senior", "91"],
  ["Senior scope or a standout win", "100"],
] as const;

export function HowGraded({ mode }: { mode: Mode }) {
  const [active, setActive] = useState<string | null>(null);
  const ref = useRef<HTMLDetailsElement>(null);

  // LinkedIn: the pie is the pillars alone; the checks move that grade (listed under it).
  const li = mode === "linkedin";
  const pillarTotal = PILLARS[mode].reduce((s, p) => s + p.weight, 0);
  const parts: Item[] = [
    ...PILLARS[mode].map((p) => ({ id: p.key, name: p.name, tip: p.def, share: li ? (p.weight * 100) / pillarTotal : p.weight, color: INK[p.key] })),
    ...CHECKS[mode]
      .filter((c) => !c.penalty && !li)
      .map((c, i) => ({ id: c.label, name: c.label, tip: c.what, share: checkShare(mode, c), color: CHECK_INK[i % CHECK_INK.length] })),
  ];
  // Tenths that add up to exactly 100 (whole numbers would round small checks to 0).
  const tenths = roundToTotal(parts.map((p) => p.share * 10), 1000);
  const slices = parts.map((p, i) => ({ ...p, share: tenths[i] / 10 }));
  // LinkedIn hides its penalty (Open to Work): a negative row read as confusing.
  const penalties = CHECKS[mode]
    .filter((c) => c.penalty && !li)
    .map((c) => ({ id: c.label, name: c.label, tip: c.what, share: Math.round(checkShare(mode, c) * 10) / 10 }));
  // LinkedIn checks: not slices. Each one's full swing in grade points (checkMove's CHECK_STEP
  // slope), before the −CHECK_DOWN / +CHECK_UP cap. Tenths that add up to LI_CHECKS_WEIGHT.
  const liChecks = li ? CHECKS.linkedin.filter((c) => !c.penalty) : [];
  const liTenths = roundToTotal(liChecks.map((c) => checkShare(mode, c) * 10), Math.round(checksWeight(mode) * 10));
  const checkRows = liChecks.map((c, i) => ({ id: c.label, name: c.label, tip: c.what, share: liTenths[i] / 10, color: CHECK_INK[i % CHECK_INK.length] }));

  // Angles, clockwise from 12 o'clock.
  let at = 0;
  const placed = slices.map((s) => {
    const a0 = at;
    at += (s.share / 100) * 2 * Math.PI;
    return { ...s, a0, a1: at };
  });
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
    onFocus: () => setActive(id),
    onBlur: () => setActive(null),
  });

  // i: position in its 2-column grid; odd = right column on sm+.
  const row = (i: number, id: string, name: string, tip: string, swatch: React.ReactNode, value: React.ReactNode, red = false) => (
    <li
      key={id}
      tabIndex={0}
      {...hover(id)}
      className={`group relative flex items-center gap-2 rounded-md px-1.5 py-1 outline-none transition-colors ${active === id ? "bg-secondary" : ""}`}
    >
      <Tip text={tip} right={i % 2 === 1} />
      {swatch}
      <span className="truncate">{name}</span>
      <span className={`ml-auto shrink-0 pl-2 text-right ${red ? "text-pen" : ""}`}>{value}</span>
    </li>
  );

  return (
    <details ref={ref} id="how" className="group/how relative z-30 panel rounded-3xl">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold tracking-tight">How {mode === "linkedin" ? "a LinkedIn" : "a resume"} is graded</span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open/how:rotate-180" aria-hidden />
      </summary>

      <div className="space-y-5 border-t border-white/70 px-5 pb-6 pt-5 sm:px-6 lg:absolute lg:right-0 lg:top-full lg:z-30 lg:mt-2 lg:max-h-[85vh] lg:w-[min(800px,85vw)] lg:overflow-y-auto lg:rounded-3xl lg:border lg:border-white/75 lg:bg-white lg:backdrop-blur-xl lg:shadow-[0_12px_40px_rgba(16,24,40,0.12)]">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <svg
            viewBox="0 0 240 240"
            className="size-72 shrink-0 overflow-visible"
            role="img"
            aria-label={slices.map((s) => `${s.name} ${pct(s.share)}`).join(", ")}
            onMouseLeave={() => setActive(null)}
          >
            {placed.map((s) => {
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
                  animate={{ opacity: shown && !on ? 0.35 : 1 }}
                  transition={{ duration: 0.15 }}
                  onMouseEnter={() => setActive(s.id)}
                  className="cursor-pointer"
                />
              );
            })}
            <text x={C} y={C - 10} textAnchor="middle" className="fill-muted-foreground text-[12px]">
              {shown ? shown.name : "Total"}
            </text>
            <text x={C} y={C + 20} textAnchor="middle" className="fill-foreground text-[30px] font-semibold">
              {pct(shown ? shown.share : 100)}
            </text>
          </svg>

          <div className="w-full min-w-0 flex-1">
            <ul className="grid gap-x-4 text-sm sm:grid-cols-2" onMouseLeave={() => setActive(null)}>
              {slices.map((s, i) =>
                row(i, s.id, s.name, s.tip, <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden />, pct(s.share))
              )}
            </ul>
            <div className="mt-1 flex items-baseline justify-between border-t border-white/70 px-1.5 pt-1.5 text-sm font-semibold">
              Total <span>{pct(100)}</span>
            </div>
            {li && (
              <div className="mt-3 px-1.5 text-sm font-semibold">Checks</div>
            )}
            <ul className="mt-1 grid gap-x-4 text-sm sm:grid-cols-2" onMouseLeave={() => setActive(null)}>
              {checkRows.map((c, i) =>
                row(i, c.id, c.name, c.tip, <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />, String(c.share))
              )}
              {penalties.map((c, i) =>
                row(checkRows.length + i, c.id, c.name, c.tip, <span className="size-2.5 shrink-0 rounded-full" style={{ background: "var(--pen)" }} aria-hidden />, `−${pct(c.share)}`, true)
              )}
            </ul>
            <div className="mt-4 px-1.5 text-sm font-semibold">Realistic max</div>
            <ul className="mt-1 text-sm">
              {CAPS.map(([level, max]) => (
                <li key={level} className="flex items-baseline justify-between gap-4 px-1.5 py-1">
                  <span>{level}</span>
                  <span className="shrink-0">{max}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-end px-1.5">
              <GradingGuide mode={mode} />
            </div>
          </div>
        </div>
      </div>
    </details>
  );
}
