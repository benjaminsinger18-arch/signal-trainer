"use client";

import { motion } from "motion/react";
import { CountUp } from "./count-up";

export function scoreColor(score: number) {
  if (score >= 70) return "var(--pass)";
  if (score >= 40) return "var(--warn)";
  return "var(--pen)";
}

// How many of the 4 wifi arcs a score lights (the dot is always on).
export function signalBars(score: number) {
  return score >= 85 ? 4 : score >= 70 ? 3 : score >= 50 ? 2 : score >= 30 ? 1 : 0;
}

// Dark at the bottom, light at the top, in the score's hue (same look as the tab icon).
const SIGNAL_INK = {
  pass: ["#14532d", "#4ade80"],
  warn: ["#7c2d12", "#fb923c"],
  pen: ["#7f1d1d", "#f87171"],
} as const;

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
  const [dark, light] = SIGNAL_INK[score >= 70 ? "pass" : score >= 40 ? "warn" : "pen"];
  return (
    <svg viewBox="-10 -2 220 172" className={className} role="img" aria-label={`Signal: ${bars} of 4 bars`}>
      <defs>
        <linearGradient id="signal-ink" x1="0" y1={CY} x2="0" y2={CY - RADII[3]} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={dark} />
          <stop offset="1" stopColor={light} />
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
      <motion.circle cx={CX} cy={CY - 2} r={13} fill={dark} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.25 }} style={{ transformOrigin: `${CX}px ${CY - 2}px` }} />
    </svg>
  );
}

// A letter grade written in red pen, circled by hand. "sm" sits beside the signal.
export function GradeMark({ grade, score, size = "lg" }: { grade: string; score: number; size?: "sm" | "lg" }) {
  const sm = size === "sm";
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${sm ? "size-20" : "size-36 sm:size-44"}`}
      aria-label={`Grade ${grade}, ${score} out of 100`}
    >
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full text-pen" aria-hidden>
        <motion.path
          d="M100 18 C 150 14, 186 52, 182 102 C 178 152, 140 186, 94 182 C 46 178, 14 142, 18 96 C 22 54, 58 22, 112 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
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
        className={`font-hand font-bold leading-none text-pen ${sm ? "text-4xl" : "text-7xl sm:text-8xl"}`}
      >
        {grade}
      </motion.span>
      <CountUp to={score} delay={0.4} className={`absolute font-hand font-semibold text-pen ${sm ? "-bottom-2 -right-3 text-xl" : "-bottom-1 right-1 text-2xl"}`} />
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
