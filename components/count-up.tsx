"use client";

// Count Up by unlumen, from 21st.dev (https://21st.dev/unlumen/count-up).
// Trimmed to the odometer ("slide") effect and sized in em, so it needs no measuring library.

import { useEffect, useRef } from "react";
import { motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";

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

export function CountUp({ to, duration = 1.2, delay = 0, className }: { to: number; duration?: number; delay?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const target = Math.max(0, Math.round(to));
  const start = useMotionValue(reduced ? target : 0);
  const value = useSpring(start, { damping: 20 + 40 / duration, stiffness: 100 / duration });
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    if (reduced) return value.jump(target);
    const t = setTimeout(() => start.set(target), delay * 1000);
    return () => clearTimeout(t);
  }, [inView, reduced, target, delay, start, value]);

  const places = String(target).length;
  return (
    <span ref={ref} className={`inline-flex tabular-nums ${className ?? ""}`} aria-label={String(target)}>
      {Array.from({ length: places }, (_, i) => (
        <Digit key={i} value={value} place={10 ** (places - 1 - i)} />
      ))}
    </span>
  );
}
