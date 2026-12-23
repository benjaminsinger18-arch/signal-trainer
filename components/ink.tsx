"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

// Red-pen marks that draw themselves once, as the line scrolls into view.
// The strike is hand-drawn by rough-notation (MIT, github.com/rough-stuff/rough-notation).
const WHEN = { once: true, margin: "0px 0px -12% 0px" } as const;

// The old wording, crossed out.
export function Struck({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  const color = strong ? "var(--pen)" : "color-mix(in srgb, var(--pen) 70%, transparent)";
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, WHEN);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!seen || !el) return;
    let off = false;
    let note: { show(): void; remove(): void } | undefined;
    import("rough-notation").then(({ annotate }) => {
      if (off) return;
      note = annotate(el, { type: "strike-through", color, multiline: true, iterations: 1, strokeWidth: 1.5, padding: 0, animate: !reduced, animationDuration: 700 });
      note.show();
    });
    return () => {
      off = true;
      note?.remove();
    };
  }, [seen, color, reduced]);
  // The library adds its drawing next to the text, so the text gets a parent of its own.
  return (
    <del className="relative block no-underline">
      <span ref={ref} className="relative">
        {children}
      </span>
    </del>
  );
}

// A straight highlighter bar that wipes in along the text, line after line.
export function Highlight({ color, children }: { color: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, WHEN);
  const reduced = useReducedMotion();
  return (
    <motion.mark
      ref={ref}
      className="rounded-[3px] bg-transparent bg-no-repeat px-1 py-0.5 text-foreground"
      style={{ backgroundImage: `linear-gradient(${color}, ${color})` }}
      initial={{ backgroundSize: "0% 100%" }}
      animate={seen ? { backgroundSize: "100% 100%" } : undefined}
      transition={{ duration: reduced ? 0 : 0.7, ease: "easeInOut" }}
    >
      {children}
    </motion.mark>
  );
}

// A wavy underline, wiped in left to right by a copy of the text that shows only its squiggle.
export function Squiggle({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, WHEN);
  const reduced = useReducedMotion();
  return (
    <span ref={ref} className="relative inline-block">
      {children}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 select-none text-transparent underline decoration-pen decoration-wavy decoration-[1.5px] underline-offset-[5px]"
        initial={{ clipPath: "inset(0% 100% -40% 0%)" }}
        animate={seen ? { clipPath: "inset(0% 0% -40% 0%)" } : undefined}
        transition={{ duration: reduced ? 0 : 0.9, ease: "easeInOut" }}
      >
        {children}
      </motion.span>
    </span>
  );
}

// The number of a fix, ticked off by the pen when it's done.
export function TickedNumber({ n, done }: { n: number; done: boolean }) {
  return (
    <span className="relative inline-block w-fit self-start font-hand text-2xl font-bold leading-none text-pen">
      <span className={`transition-opacity ${done ? "opacity-30" : ""}`}>{n}</span>
      {done && (
        <svg viewBox="0 0 32 32" className="absolute -left-2 -top-1.5 size-8 overflow-visible text-pass" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <motion.path d="M5 17 C 8 19, 10 22, 12 26 C 16 17, 22 9, 30 3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: "easeOut" }} />
        </svg>
      )}
    </span>
  );
}
