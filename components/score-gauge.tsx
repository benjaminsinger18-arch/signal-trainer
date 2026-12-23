"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion } from "motion/react";
import { CountUp, useCountUp } from "./count-up";
import { PenMark, SignalMood, arcMood, dotMood, letterMood, litMood, skyFor } from "./signal-mood";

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

// How many of the 4 wifi arcs a score lights (the dot is always on), in step with the rank
// names in lib/quips.ts: under 40 dot only, "One bar" and "Buffering" 1, "Two bars" 2,
// "Steady 4G" and "Getting strong" 3, "High signal" 4.
export function signalBars(score: number) {
  const s = Math.round(score);
  return s >= 90 ? 4 : s >= 70 ? 3 : s >= 60 ? 2 : s >= 40 ? 1 : 0;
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

// The count under the meter (GradeLine): the bars rise with the same number, on the same clock.
export const COUNT_DELAY = 0.4;
export const COUNT_DURATION = 1.2;
// Once the number lands and the rank has dropped in, the signal reacts to it.
const MOOD_AT = COUNT_DELAY + COUNT_DURATION + 0.7;

// The main attraction: a wifi signal. Better score, more bars. The bars and blue climb live with
// the red number: each arc lights the moment the count passes its threshold.
export function SignalMeter({ score, from, className = "" }: { score: number; from?: number; className?: string }) {
  const { ref, value, target, inView } = useCountUp<SVGSVGElement>(score, { duration: COUNT_DURATION, delay: COUNT_DELAY, from });
  const reduced = Boolean(useReducedMotion());
  const lit = reduced || !inView ? {} : litMood(score, MOOD_AT);
  const dot = reduced || !inView ? {} : dotMood(score, MOOD_AT);
  const [live, setLive] = useState(() => Math.round(value.get()));
  useMotionValueEvent(value, "change", (v) => setLive(Math.round(v)));
  const bars = signalBars(live);
  const [weak, strong] = SIGNAL_BLUE[scoreBand(live)];
  // One gradient id per meter: a shared id resolves to the first copy on the page, and if that
  // copy is hidden the arcs paint nothing (only the dot showed).
  const ink = `signal-ink-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg ref={ref} viewBox={`-10 ${-2 - skyFor(score)} 220 ${172 + skyFor(score)}`} className={`overflow-visible ${className}`} role="img" aria-label={`Signal: ${signalBars(target)} of 4 bars`}>
      <defs>
        <linearGradient id={ink} x1="0" y1={CY} x2="0" y2={CY - RADII[3]} gradientUnits="userSpaceOnUse">
          <motion.stop offset="0" initial={false} animate={{ stopColor: weak }} transition={{ duration: 0.3 }} />
          <motion.stop offset="1" initial={false} animate={{ stopColor: strong }} transition={{ duration: 0.3 }} />
        </linearGradient>
      </defs>
      {RADII.map((r, i) => (
        <motion.path
          key={r}
          d={arcPath(r)}
          fill="none"
          stroke="var(--border)"
          strokeWidth={17}
          strokeLinecap="round"
          animate={inView ? arcMood(score, r, i) : undefined}
          transition={reduced ? { duration: 0 } : { delay: MOOD_AT + 0.6 + (3 - i) * 0.35, type: "spring", stiffness: 70, damping: 9 }}
        />
      ))}
      <motion.g {...lit}>
      {RADII.slice(0, bars).map((r) => (
        <motion.path
          key={r}
          d={arcPath(r)}
          fill="none"
          stroke={`url(#${ink})`}
          strokeWidth={17}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
      ))}
      </motion.g>
      <motion.g {...dot}>
      <motion.circle cx={CX} cy={CY - 2} r={13} initial={{ scale: 0, fill: weak }} animate={{ scale: 1, fill: weak }} transition={{ duration: 0.25 }} style={{ transformOrigin: `${CX}px ${CY - 2}px` }} />
      </motion.g>
      {inView && <SignalMood score={score} at={MOOD_AT} reduced={reduced} arc={arcPath(RADII[3])} cx={CX} cy={CY} />}
    </svg>
  );
}

// Under the signal: letter bottom left in a red-pen circle, number bottom right, same red handwriting.
// The number is the whole score (rounded), the same one the letter is read from.
// The handwriting font leans, so its ink sits off the middle of its box. This moves the text so
// the ink itself is centered.
function useInkCenter<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null);
  const [shift, setShift] = useState<string>();
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      const ctx = document.createElement("canvas").getContext("2d");
      if (!live || !ref.current || !ctx) return;
      const { fontWeight, fontFamily } = getComputedStyle(ref.current);
      ctx.font = `${fontWeight} 100px ${fontFamily}`;
      const m = ctx.measureText(text);
      const x = (m.width - m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2;
      const y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent - m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / 2;
      setShift(`${(x / 100).toFixed(3)}em ${(y / 100).toFixed(3)}em`);
    });
    return () => {
      live = false;
    };
  }, [text]);
  return { ref, style: { translate: shift } };
}

export function GradeLine({ grade, score, from, className = "mx-auto w-52 sm:w-60" }: { grade: string; score: number; from?: number; className?: string }) {
  const shown = Math.round(score);
  const letterInk = useInkCenter<HTMLSpanElement>(grade);
  const numberInk = useInkCenter<HTMLSpanElement>(String(shown));
  return (
    // Circle and number get the same width, so the mark between them has equal room on both sides.
    // Sizes follow the row's own width (cqw), so it fits any card.
    <div className={`@container ${className}`} aria-label={`Grade ${grade}, ${shown} out of 100`}>
    <div className="grid grid-cols-[1fr_1fr_1fr] items-center">
      <div className="relative inline-flex aspect-square w-full items-center justify-center">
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
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.35 }}
          className="font-hand text-[20cqw] font-bold leading-none text-pen"
        >
          <span {...letterInk} className="inline-block">
            <motion.span className="inline-block" {...letterMood(score, MOOD_AT)}>
              {grade}
            </motion.span>
          </span>
        </motion.span>
      </div>
      <span className="flex justify-center">
        <PenMark score={score} at={MOOD_AT} />
      </span>
      <span {...numberInk} className={`flex justify-center font-hand font-bold leading-none text-pen ${shown > 99 ? "text-[25cqw]" : "text-[30cqw]"}`}>
        <CountUp to={shown} from={from} delay={COUNT_DELAY} duration={COUNT_DURATION} className="tabular-nums" />
      </span>
    </div>
    </div>
  );
}

// After the count: when the rank and the score rows drop in.
export const AFTER_COUNT = COUNT_DELAY + COUNT_DURATION + 0.4;

// A score bar that fills from empty after `delay` seconds, with a little overshoot.
export function RisingBar({ score, delay }: { score: number; delay: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
      <motion.div
        className="h-full rounded-full"
        style={{ background: scoreColor(score) }}
        initial={{ width: "0%" }}
        animate={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        transition={{ delay, type: "spring", stiffness: 120, damping: 14 }}
      />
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
