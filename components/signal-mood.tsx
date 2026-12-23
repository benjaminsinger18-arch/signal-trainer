"use client";

import { motion, useReducedMotion, type TargetAndTransition, type Transition } from "motion/react";

// How the signal takes the grade, one mood per letter (index = tens digit, like lib/quips.ts).
// Passing grades get a pen mark: star, smile, shrug, frown. Under 60 the signal itself goes:
// it stutters, clouds over, rains, sags, collapses, flatlines. Each plays once, then rests.
export const moodOf = (score: number) => Math.max(0, Math.min(9, Math.floor(Math.round(score) / 10)));

// Where the letter comes to rest: upright in its circle down to flat on its side.
const LEAN: Record<number, { rotate: number; y: number; opacity?: number }> = {
  9: { rotate: -6, y: 0 },
  8: { rotate: -6, y: 0 },
  7: { rotate: -6, y: 0 },
  6: { rotate: 10, y: 3 },
  5: { rotate: 18, y: 6 },
  4: { rotate: 24, y: 8 },
  3: { rotate: 31, y: 9 },
  2: { rotate: 40, y: 12 },
  1: { rotate: 62, y: 15, opacity: 0.8 },
  0: { rotate: 90, y: 19, opacity: 0.6 },
};

export function letterMood(score: number, at: number): { animate: TargetAndTransition; transition: Transition } {
  const m = moodOf(score);
  const end = { opacity: 1, ...LEAN[m] };
  if (m === 9) return { animate: { ...end, scale: [1, 1.35, 0.94, 1.08, 1] }, transition: { delay: at, duration: 0.8 } };
  if (m === 8) return { animate: { ...end, y: [0, -12, 0, -4, 0] }, transition: { delay: at, duration: 0.7 } };
  if (m === 7) return { animate: { ...end, rotate: [-6, 5, -11, -6] }, transition: { delay: at, duration: 0.9 } };
  // Lower grades fall further and settle slower.
  return { animate: end, transition: { delay: at, type: "spring", stiffness: 40 + m * 14, damping: 5 + (6 - m) * 0.8 } };
}

// The four empty arcs: they sag in the 20s and lie in a heap under 20.
export function arcMood(score: number, r: number, i: number): TargetAndTransition {
  const m = moodOf(score);
  if (m > 2) return {};
  if (m === 2) return { rotate: [6, -9, 11, -7][i], y: 4 + i * 5 };
  return { y: 6 + r * Math.SQRT1_2 - i * 2, rotate: [-14, 10, -6, m ? 4 : 2][i] };
}

// Lit arcs that can't hold: a flicker in the 60s, a stutter in the 50s.
export function litMood(score: number, at: number): { animate?: TargetAndTransition; transition?: Transition } {
  const m = moodOf(score);
  if (m === 6) return { animate: { opacity: [1, 0.25, 1, 0.5, 1] }, transition: { delay: at, duration: 0.9 } };
  if (m === 5) return { animate: { opacity: [1, 0.1, 0.9, 0.1, 0.1, 0.8, 0.1, 0.55] }, transition: { delay: at, duration: 2.4 } };
  if (m === 4) return { animate: { opacity: 0.45 }, transition: { delay: at + 0.8, duration: 1 } };
  return {};
}

// S-O-S on the dot, for "SOS only".
const SOS = [1, 1, 1, 3, 3, 3, 1, 1, 1].flatMap((n) => [...Array(n).fill(1), 0.15]);

export function dotMood(score: number, at: number): { animate?: TargetAndTransition; transition?: Transition } {
  const m = moodOf(score);
  if (m === 3) return { animate: { opacity: SOS }, transition: { delay: at + 0.6, duration: 4, ease: "linear" } };
  if (m <= 1) return { animate: { opacity: 0.35 }, transition: { delay: at + 0.4, duration: 1.6 } };
  return {};
}

const PEN = { fill: "none", stroke: "var(--pen)", strokeWidth: 4.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Stroke({ d, at, time = 0.35 }: { d: string; at: number; time?: number }) {
  return (
    <motion.path
      d={d}
      {...PEN}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ pathLength: { delay: at, duration: time, ease: "easeInOut" }, opacity: { delay: at, duration: 0.01 } }}
    />
  );
}

// The teacher's mark beside the grade: a star for an A, a face for B to D.
const MOUTH: Record<number, string> = {
  8: "M176 27 C 181 37, 195 37, 200 26",
  7: "M177 31 C 184 29, 192 32, 200 29",
  6: "M177 35 C 182 26, 194 26, 200 35",
};

export function PenMark({ score, at }: { score: number; at: number }) {
  const m = moodOf(score);
  const reduced = useReducedMotion();
  if (m < 6) return null;
  const t = reduced ? 0 : at;
  return (
    <svg viewBox="166 2 42 42" className="size-8 shrink-0 overflow-visible sm:size-9" aria-hidden>
      {m === 9 ? (
        <Stroke d="M176 40 L 187 6 L 199 40 L 170 19 L 204 18 L 176 40" at={t + 0.25} time={reduced ? 0 : 0.8} />
      ) : (
        <>
          <Stroke d="M182 13 L 182.5 18" at={t + 0.2} time={reduced ? 0 : 0.1} />
          <Stroke d="M194 12 L 194.5 17" at={t + 0.35} time={reduced ? 0 : 0.1} />
          <Stroke d={MOUTH[m]} at={t + 0.55} time={reduced ? 0 : 0.35} />
        </>
      )}
    </svg>
  );
}

// Clouds float above the arcs, never on them: the meter gets this much extra room on top.
const CLOUD_UP = 58;
export const skyFor = (score: number) => (moodOf(score) <= 4 ? CLOUD_UP : 0);

const DROPS = [18, 71, 45, 96, 30, 84, 58, 8, 90, 38, 64, 22, 77, 50, 12, 87];

export function SignalMood({ score, at, reduced, arc, cx, cy }: { score: number; at: number; reduced: boolean; arc: string; cx: number; cy: number }) {
  const m = moodOf(score);
  const t = reduced ? 0 : at;
  const ripples = reduced ? 0 : m === 9 ? 3 : m === 8 ? 1 : 0;
  const rain = reduced ? 0 : [16, 14, 12, 7][m] ?? 0;
  const dark = ["#667085", "#7b8698", "#8d97a8", "#9ea7b6", "#b3bac6"][m];
  return (
    <g>
      {Array.from({ length: ripples }, (_, i) => (
        <motion.path
          key={i}
          d={arc}
          fill="none"
          stroke="#0a6cff"
          strokeWidth={7}
          strokeLinecap="round"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: 1.32, y: -14, opacity: [0, 0.55, 0] }}
          transition={{ delay: t + i * 0.32, duration: 1.1, ease: "easeOut" }}
          style={{ transformBox: "view-box", transformOrigin: `${cx}px ${cy}px` }}
        />
      ))}
      {m <= 4 && (
        <>
          {Array.from({ length: rain }, (_, i) => (
            <motion.line
              key={i}
              x1={48 + DROPS[i]}
              x2={45 + DROPS[i]}
              y1={48 - CLOUD_UP}
              y2={58 - CLOUD_UP}
              stroke="#6f8fb8"
              strokeWidth={2.5}
              strokeLinecap="round"
              initial={{ y: 0, opacity: 0 }}
              animate={{ y: 104 + CLOUD_UP, opacity: [0, 0.9, 0.9, 0] }}
              transition={{ delay: t + 0.9 + ((i * 5) % rain) * 0.07, duration: 0.95, repeat: m === 3 ? 3 : 4, repeatDelay: 0.15, ease: "easeIn" }}
            />
          ))}
          <motion.path
            d="M58 46 C 38 46, 36 22, 56 21 C 58 2, 88 -4, 98 11 C 112 0, 136 8, 134 25 C 154 24, 156 46, 138 46 Z"
            fill={dark}
            initial={{ x: -70, y: -CLOUD_UP, opacity: 0 }}
            animate={{ x: 0, y: -CLOUD_UP, opacity: 1 }}
            transition={{ delay: t, duration: reduced ? 0 : 1.1, ease: "easeOut" }}
          />
        </>
      )}
      {m === 0 && (
        <Stroke d="M-4 54 L 40 54 L 48 54 L 55 32 L 64 76 L 71 54 L 84 54 L 89 46 L 95 60 L 100 54 L 204 54" at={t + 1.4} time={reduced ? 0 : 2.2} />
      )}
    </g>
  );
}
