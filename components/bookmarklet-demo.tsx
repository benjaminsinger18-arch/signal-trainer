"use client";

// A looping demo of the LinkedIn import, drawn in code (no video file): show the bookmarks
// bar, drag the button up, open the profile, click the bookmark, get a score.
import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Bookmark } from "lucide-react";

// Mac (and iPad) get ⌘; everyone else Ctrl. Read after mount so the server render matches.
export function useIsMac() {
  const [mac, setMac] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    setMac(/mac|iphone|ipad/i.test(nav.userAgentData?.platform || nav.platform || nav.userAgent));
  }, []);
  return mac;
}

export function Keys({ keys, className = "" }: { keys: string[]; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`}>
      {keys.map((k) => (
        <kbd key={k} className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-foreground/15 bg-white px-1 font-sans text-[11px] font-medium shadow-[0_1px_0_rgba(16,24,40,0.15)]">
          {k}
        </kbd>
      ))}
    </span>
  );
}

// Phase start times (ms) within one loop. The last entry is the loop length.
const T = [0, 1100, 1700, 2400, 3400, 3900, 5000, 5900, 6600, 6800, 9600];
const KEYS = 0, BAR = 1, TO_CHIP = 2, DRAG = 3, DROPPED = 4, TYPE = 5, PROFILE = 6, TO_BAR = 7, CLICK = 8, SCORE = 9;

const HOME = "signal-trainer.vercel.app";
const PROFILE_URL = "linkedin.com/in/you";
const SCORE_VALUE = 72;

// Cursor spot (percent of the frame) for each phase.
const CURSOR: Record<number, [number, number]> = {
  [KEYS]: [86, 88], [BAR]: [86, 88], [TO_CHIP]: [16, 74], [DRAG]: [9, 34], [DROPPED]: [9, 34],
  [TYPE]: [62, 80], [PROFILE]: [62, 80], [TO_BAR]: [9, 34], [CLICK]: [9, 34], [SCORE]: [9, 34],
};

const STEP_TINT = ["#2e6be6", "#0a66c2", "#7a4fe0"];

function Chip({ dark }: { dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-medium ${dark ? "bg-foreground text-background" : "bg-white text-foreground shadow-sm"}`}
    >
      <Bookmark className="size-2.5" aria-hidden /> Grade my LinkedIn
    </span>
  );
}

export function BookmarkletDemo() {
  const mac = useIsMac();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(KEYS);
  const [running, setRunning] = useState(false);
  const [typed, setTyped] = useState(0);
  const score = useMotionValue(0);
  const scoreText = useTransform(score, (v) => Math.round(v));

  // Only play while on screen and the tab is visible.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = false;
    const sync = () => setRunning(seen && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // Phase clock.
  useEffect(() => {
    if (reduced || !running) return;
    const id = setTimeout(() => setPhase((p) => (p + 1) % (T.length - 1)), T[phase + 1] - T[phase]);
    return () => clearTimeout(id);
  }, [phase, running, reduced]);

  // Typing the profile link, and the score count.
  useEffect(() => {
    if (reduced) {
      score.set(SCORE_VALUE);
      return;
    }
    if (!running) return;
    if (phase === TYPE) {
      setTyped(0);
      const id = setInterval(() => setTyped((n) => Math.min(PROFILE_URL.length, n + 1)), 45);
      return () => clearInterval(id);
    }
    if (phase === SCORE) {
      const c = animate(score, SCORE_VALUE, { duration: 1.1, ease: "easeOut" });
      return () => c.stop();
    }
    // Reset once the score card has faded out, so it never flashes 0.
    if (phase === BAR) score.set(0);
  }, [phase, score, reduced, running]);

  // Reduced motion: hold the finished picture.
  const p = reduced ? SCORE : phase;
  const barOpen = p >= BAR;
  const inBar = p >= DROPPED;
  const onProfile = p >= PROFILE;
  const address = p < TYPE ? HOME : p === TYPE ? PROFILE_URL.slice(0, typed) : PROFILE_URL;
  const step = p < TYPE ? 0 : p < TO_BAR ? 1 : 2;
  const [cx, cy] = CURSOR[p];
  const keys = mac ? ["⌘", "⇧", "B"] : ["Ctrl", "⇧", "B"];

  return (
    <div ref={ref} aria-hidden className="relative aspect-[16/7] w-full select-none overflow-hidden rounded-2xl border border-white/70 bg-white/55 text-foreground sm:aspect-[16/5]">
      <div className="absolute inset-0 flex flex-col">
        {/* Window chrome: dots, address, step markers. */}
        <div className="flex h-[22%] items-center gap-2 border-b border-foreground/[0.06] bg-white/80 px-3">
          <span className="flex gap-1">
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <span key={c} className="size-2 rounded-full" style={{ background: c }} />
            ))}
          </span>
          <span className="flex h-[62%] min-w-0 flex-1 items-center truncate rounded-md bg-foreground/[0.05] px-2 text-[11px] text-muted-foreground">
            {address}
            {p === TYPE && <span className="ml-px inline-block h-3 w-px animate-pulse bg-foreground" />}
          </span>
          <span className="flex gap-1">
            {STEP_TINT.map((c, i) => (
              <span
                key={c}
                className="inline-flex size-4 items-center justify-center rounded-full text-[9px] font-semibold transition-colors duration-300"
                style={i === step ? { background: c, color: "white" } : { background: "rgba(16,24,40,0.07)", color: "rgba(16,24,40,0.45)" }}
              >
                {i + 1}
              </span>
            ))}
          </span>
        </div>

        {/* Bookmarks bar: space is kept, it slides open in place. */}
        <motion.div
          className="flex h-[17%] origin-top items-center border-b border-foreground/[0.06] bg-white/90 px-2"
          initial={false}
          animate={{ scaleY: barOpen ? 1 : 0, opacity: barOpen ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.span initial={false} animate={{ opacity: inBar ? 1 : 0, scale: p === CLICK ? 0.92 : 1 }} transition={{ duration: 0.15 }}>
            <Chip />
          </motion.span>
        </motion.div>

        {/* Page. */}
        <div className="relative flex-1">
          <motion.div className="absolute inset-0 flex flex-col justify-center gap-2 px-4" initial={false} animate={{ opacity: onProfile ? 0 : 1 }} transition={{ duration: 0.25 }}>
            <span className="h-2 w-2/5 rounded-full bg-foreground/70" />
            <span className="h-1.5 w-1/4 rounded-full bg-foreground/20" />
            <span className="mt-1 transition-opacity" style={{ opacity: p >= DRAG ? 0.25 : 1 }}>
              <Chip dark />
            </span>
          </motion.div>

          <motion.div className="absolute inset-0" initial={false} animate={{ opacity: onProfile ? 1 : 0 }} transition={{ duration: 0.3 }}>
            <div className="h-[34%] bg-[#0a66c2]/25" />
            <span className="absolute left-4 top-[14%] aspect-square h-[40%] max-h-12 rounded-full border-2 border-white bg-[#0a66c2]/45" />
            <div className="absolute left-4 right-[45%] top-[64%] flex flex-col gap-1.5">
              <span className="h-2 w-3/4 rounded-full bg-foreground/60" />
              <span className="h-1.5 w-full rounded-full bg-foreground/20" />
            </div>
          </motion.div>

          <motion.div
            className="absolute right-4 top-[12%] flex flex-col items-center rounded-xl bg-white px-3 py-1.5 shadow-[0_8px_24px_rgba(16,24,40,0.14)]"
            initial={false}
            animate={{ opacity: p >= SCORE ? 1 : 0, scale: p >= SCORE ? 1 : 0.9 }}
            transition={{ duration: 0.25 }}
          >
            <motion.span className="text-2xl font-bold leading-none text-pen">{scoreText}</motion.span>
            <span className="mt-0.5 text-[9px] text-muted-foreground">/ 100</span>
          </motion.div>
        </div>

        {/* Shortcut keys. */}
        <motion.div
          className="absolute inset-x-0 top-[44%] flex justify-center"
          initial={false}
          animate={{ opacity: p <= BAR ? 1 : 0, y: p <= BAR ? 0 : -6 }}
          transition={{ duration: 0.25 }}
        >
          <motion.span animate={{ scale: p === BAR ? 0.94 : 1 }} transition={{ duration: 0.12 }} className="rounded-xl bg-white/90 p-1.5 shadow-[0_8px_24px_rgba(16,24,40,0.12)]">
            <Keys keys={keys} className="gap-1 [&>kbd]:h-7 [&>kbd]:min-w-7 [&>kbd]:text-sm" />
          </motion.span>
        </motion.div>

        {/* Cursor, carrying the chip while dragging. */}
        {!reduced && (
          <motion.div className="absolute" initial={false} animate={{ left: `${cx}%`, top: `${cy}%` }} transition={{ duration: p === DRAG ? 0.9 : 0.6, ease: "easeInOut" }}>
            {p === DRAG && (
              <span className="absolute left-2 top-2 opacity-90">
                <Chip dark />
              </span>
            )}
            {p === CLICK && (
              <motion.span className="absolute -left-2 -top-2 size-4 rounded-full bg-[#7a4fe0]/40" initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 0.4 }} />
            )}
            <motion.svg viewBox="0 0 16 16" className="relative size-4 drop-shadow" animate={{ scale: p === CLICK || p === DRAG ? 0.88 : 1 }}>
              <path d="M2 1.5 13.5 8.2 8.4 9.3 6 14.2Z" fill="#101828" stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
            </motion.svg>
          </motion.div>
        )}
      </div>
    </div>
  );
}
