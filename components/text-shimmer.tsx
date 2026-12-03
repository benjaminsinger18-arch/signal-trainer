"use client";

// Text Shimmer from Motion Primitives by ibelick (MIT License).
// https://github.com/ibelick/motion-primitives
// Trimmed to the one element we need (a span) and themed with the site's colors.

import { memo, useMemo } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

type Props = { children: string; className?: string; duration?: number; spread?: number };

function TextShimmerBase({ children, className, duration = 1.6, spread = 2 }: Props) {
  const width = useMemo(() => children.length * spread, [children, spread]);
  return (
    <motion.span
      className={cn(
        "relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent",
        "[--base-color:var(--muted-foreground)] [--base-gradient-color:var(--foreground)]",
        "[background-repeat:no-repeat,padding-box] [--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--base-gradient-color),#0000_calc(50%+var(--spread)))]",
        className
      )}
      initial={{ backgroundPosition: "100% center" }}
      animate={{ backgroundPosition: "0% center" }}
      transition={{ repeat: Infinity, duration, ease: "linear" }}
      style={
        {
          "--spread": `${width}px`,
          backgroundImage: "var(--bg), linear-gradient(var(--base-color), var(--base-color))",
        } as React.CSSProperties
      }
    >
      {children}
    </motion.span>
  );
}

export const TextShimmer = memo(TextShimmerBase);
