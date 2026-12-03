"use client";

// Copy Button by motion.dev, from 21st.dev (https://21st.dev/motiondotdev/motion-copy-button).
// Wired to the clipboard and styled with the site's tokens instead of its own CSS file.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Copy } from "lucide-react";

const fade = { initial: { opacity: 0, filter: "blur(4px)" }, animate: { opacity: 1, filter: "blur(0px)" }, exit: { opacity: 0, filter: "blur(4px)" } };

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const reduced = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const copy = () => {
    if (copied) return;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <motion.button
      type="button"
      onClick={copy}
      layout={!reduced}
      whileHover={reduced ? undefined : { scale: 1.04 }}
      whileTap={reduced ? undefined : { scale: 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      aria-label={copied ? "Copied" : "Copy"}
      className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center rounded-md border px-2.5 text-xs transition-colors ${
        copied ? "border-pass text-pass" : "border-border text-muted-foreground hover:border-input hover:text-foreground"
      }`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={copied ? "copied" : "copy"}
          className="flex items-center gap-1.5"
          variants={fade}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
        >
          {copied ? (
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <motion.path d="M4 12l5 5L20 6" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ type: "spring", stiffness: 300, damping: 25, delay: 0.1 }} />
            </svg>
          ) : (
            <Copy className="size-3.5" aria-hidden />
          )}
          {copied ? "Copied" : "Copy"}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
