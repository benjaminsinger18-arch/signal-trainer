"use client";

import { motion } from "motion/react";
import { CountUp } from "./count-up";

export function scoreColor(score: number) {
  if (score >= 70) return "var(--pass)";
  if (score >= 40) return "var(--warn)";
  return "var(--pen)";
}

// The one loud element: a letter grade written in red pen, circled by hand.
export function GradeMark({ grade, score }: { grade: string; score: number }) {
  return (
    <div className="relative inline-flex size-36 shrink-0 items-center justify-center sm:size-44" aria-label={`Grade ${grade}, ${score} out of 100`}>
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
        className="font-hand text-7xl font-bold leading-none text-pen sm:text-8xl"
      >
        {grade}
      </motion.span>
      <CountUp to={score} delay={0.4} className="absolute -bottom-1 right-1 font-hand text-2xl font-semibold text-pen" />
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
