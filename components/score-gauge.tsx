"use client";

import { motion } from "motion/react";
import { CountUp } from "./count-up";

// Stoplight, one color per 10 points: red -> orange -> yellow -> green. Used for numbers, bars and the grade.
const STOPLIGHT = [
  "#b91c1c", "#dc2626", "#ef4444", "#ea580c", "#f59e0b",
  "#eab308", "#a3b20a", "#65a30d", "#22a34a", "#15803d",
] as const;
// The wifi blue fades in 5 bands of 20.
export const scoreBand = (score: number) => Math.max(0, Math.min(4, Math.floor(score / 20)));
export function scoreColor(score: number) {
  return STOPLIGHT[Math.max(0, Math.min(9, Math.floor(score / 10)))];
}

// How many of the 4 wifi arcs a score lights (the dot is always on).
export function signalBars(score: number) {
  return score >= 85 ? 4 : score >= 70 ? 3 : score >= 50 ? 2 : score >= 30 ? 1 : 0;
}

// The signal is blue, like the macOS wifi icon: strong blue at the top, weak blue at the bottom.
// Weaker scores (same 5 bands) wash out the blue. [bottom, top]
const SIGNAL_BLUE = [
  ["#b9c3ce", "#8a9bb0"],
  ["#aec3dc", "#6f8fb8"],
  ["#a4c4ea", "#4f86c9"],
  ["#97c3f5", "#2a7fe0"],
  ["#8cc2ff", "#0a6cff"],
] as const;

const CX = 100;
const CY = 156;
const RADII = [36, 70, 104, 138];
const arcPath = (r: number) => {
  const d = r * Math.SQRT1_2;
  return `M ${CX - d} ${CY - d} A ${r} ${r} 0 0 1 ${CX + d} ${CY - d}`;
};

// The main attraction: a wifi signal. Better score, more bars.
export function SignalMeter({ score, className = "" }: { score: number; className?: string }) {
  const bars = signalBars(score);
  const [weak, strong] = SIGNAL_BLUE[scoreBand(score)];
  return (
    <svg viewBox="-10 -2 220 172" className={className} role="img" aria-label={`Signal: ${bars} of 4 bars`}>
      <defs>
        <linearGradient id="signal-ink" x1="0" y1={CY} x2="0" y2={CY - RADII[3]} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={weak} />
          <stop offset="1" stopColor={strong} />
        </linearGradient>
      </defs>
      {RADII.map((r) => (
        <path key={r} d={arcPath(r)} fill="none" stroke="var(--border)" strokeWidth={17} strokeLinecap="round" />
      ))}
      {RADII.slice(0, bars).map((r, i) => (
        <motion.path
          key={r}
          d={arcPath(r)}
          fill="none"
          stroke="url(#signal-ink)"
          strokeWidth={17}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.25 + i * 0.18, duration: 0.35, ease: "easeOut" }}
        />
      ))}
      <motion.circle cx={CX} cy={CY - 2} r={13} fill={weak} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.25 }} style={{ transformOrigin: `${CX}px ${CY - 2}px` }} />
    </svg>
  );
}

// Under the signal: letter bottom left in a red-pen circle, number bottom right, same red handwriting.
export function GradeLine({ grade, score, exact, className = "mx-auto w-52 sm:w-60" }: { grade: string; score: number; exact?: number; className?: string }) {
  return (
    <div className={`flex items-center justify-between ${className}`} aria-label={`Grade ${grade}, ${exact !== undefined ? exact.toFixed(1) : score} out of 100`}>
      <div className="relative inline-flex size-20 shrink-0 items-center justify-center">
        <svg viewBox="0 0 200 200" className="absolute inset-0 size-full text-pen" aria-hidden>
          <motion.path
            d="M100 18 C 150 14, 186 52, 182 102 C 178 152, 140 186, 94 182 C 46 178, 14 142, 18 96 C 22 54, 58 22, 112 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
          />
        </svg>
        <motion.span
          initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
          animate={{ opacity: 1, scale: 1, rotate: -6 }}
          transition={{ delay: 0.5, duration: 0.35 }}
          className="font-hand text-5xl font-bold leading-none text-pen"
        >
          {grade}
        </motion.span>
      </div>
      <span className="inline-flex items-baseline">
        <CountUp to={exact !== undefined ? Number(exact.toFixed(1).split(".")[0]) : score} delay={0.4} className="font-hand text-6xl font-bold leading-none text-pen tabular-nums" />
        {exact !== undefined && <span className="font-hand text-5xl font-bold leading-none text-pen">.{exact.toFixed(1).split(".")[1]}</span>}
      </span>
    </div>
  );
}

export function ScoreBar({ score, color }: { score: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${Math.max(0, Math.min(100, score))}%`, background: color ?? scoreColor(score) }}
      />
    </div>
  );
}
