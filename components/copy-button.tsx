"use client";

// Copy Button by motion.dev, from 21st.dev (https://21st.dev/motiondotdev/motion-copy-button).
// Wired to the clipboard and styled with the site's tokens instead of its own CSS file.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Copy } from "lucide-react";
import { PlainButton } from "@/components/plain-button";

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
    <span className="relative inline-flex">
    <PlainButton
      type="button"
      onClick={copy}
      size="sm"
      material="tinted"
      aria-label={copied ? "Copied" : "Copy"}
      className={copied ? "bg-white/80 border-pass text-pass" : "bg-white/80 text-foreground"}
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
    </PlainButton>
    <span className="sr-only" aria-live="polite">
      {copied ? "Copied" : ""}
    </span>
    </span>
  );
}
