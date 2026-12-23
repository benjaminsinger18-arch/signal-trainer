"use client";

// Count Up by unlumen, from 21st.dev (https://21st.dev/unlumen/count-up).
// Trimmed to the odometer ("slide") effect and sized in em, so it needs no measuring library.

import { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";

// Row height in em. Taller than 1em so handwritten fonts aren't clipped.
const ROW = 1.25;

function Digit({ value, place }: { value: MotionValue<number>; place: number }) {
  // Each column is a strip of 0-9 plus a trailing 0. A column only rolls while the one
  // below it carries (9 -> 0), so every column rests on a whole digit.
  const y = useTransform(value, (raw) => {
    const v = Math.abs(raw);
    const digit = (Math.floor(v / place) % 10) + Math.max(0, (v % place) - (place - 1));
    return `${-digit * ROW}em`;
  });
  return (
    <span className="relative inline-block h-[1.25em] w-[1ch] overflow-y-clip leading-none">
      <span className="invisible block">0</span>
      <motion.span style={{ y }} className="absolute inset-x-0 top-0 flex flex-col">
        {Array.from({ length: 11 }, (_, i) => (
          <span key={i} className="flex h-[1.25em] items-center justify-center">
            {i % 10}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

// The rising value behind the count: eases from `from` (0, or his last grade) to `to` once `ref` scrolls into view, and lands
// exactly at delay + duration, so whatever drops in after it finds the final number.
// Shared so other visuals (the wifi meter) can rise in step with the number.
export function useCountUp<T extends Element>(to: number, { duration = 1.2, delay = 0, from = 0 } = {}) {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const target = Math.max(0, Math.round(to));
  const value = useMotionValue(reduced ? target : from);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    if (reduced) return value.jump(target);
    const run = animate(value, target, { delay, duration, ease: [0.16, 1, 0.3, 1] });
    return () => run.stop();
  }, [inView, reduced, target, delay, duration, value]);

  return { ref, value, target, inView };
}

export function CountUp({ to, from, duration = 1.2, delay = 0, className }: { to: number; from?: number; duration?: number; delay?: number; className?: string }) {
  const { ref, value, target } = useCountUp<HTMLSpanElement>(to, { duration, delay, from });
  const places = String(target).length;
  return (
    <span ref={ref} className={`inline-flex tabular-nums ${className ?? ""}`} aria-label={String(target)}>
      {Array.from({ length: places }, (_, i) => (
        <Digit key={i} value={value} place={10 ** (places - 1 - i)} />
      ))}
    </span>
  );
}
