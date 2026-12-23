"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { jumpTo } from "@/lib/jump";
import { GlassBar } from "./glass-bar";

// Sticky row of section names over the results. The pill slides to the section on screen.
export function SectionJump({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState("");
  const clicked = useRef("");
  const row = useRef<HTMLElement>(null);
  const settle = useRef(0); // a jump is under way: the pill goes straight to the pick
  const startJump = useRef(() => {});
  const [pill, setPill] = useState<{ x: number; width: number } | null>(null);
  const reduced = useReducedMotion();
  const ids = items.map((i) => i.id).join("|");

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const tops = ids.split("|").flatMap((id) => {
        const el = document.getElementById(id);
        return el ? [{ id, top: Math.round(el.getBoundingClientRect().top) }] : [];
      });
      const passed = tops.filter((t) => t.top <= 140);
      if (!passed.length) return setActive("");
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const line = Math.max(...passed.map((t) => t.top));
      // Two sections can sit side by side: the clicked one wins, else the left one.
      const level = atEnd ? tops.filter((t) => t.top >= line) : passed.filter((t) => t.top === line);
      setActive((level.find((t) => t.id === clicked.current) ?? level[0]).id);
    };
    const onScroll = () => {
      if (settle.current) return hold(150);
      frame ||= requestAnimationFrame(read);
    };
    // Wait until the page has been still for `ms`, then follow the scroll again.
    const hold = (ms: number) => {
      window.clearTimeout(settle.current);
      settle.current = window.setTimeout(release, ms);
    };
    const release = () => {
      if (!settle.current) return;
      window.clearTimeout(settle.current);
      settle.current = 0;
      frame ||= requestAnimationFrame(read);
    };
    startJump.current = () => hold(400);
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle.current);
      settle.current = 0;
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);

  // The pill is placed inside the row, so page scrolling can't move it.
  useEffect(() => {
    const r = row.current;
    if (!r) return;
    const place = () => {
      const b = r.querySelector<HTMLElement>("[aria-current]");
      if (b) setPill((p) => (p?.x === b.offsetLeft && p.width === b.offsetWidth ? p : { x: b.offsetLeft, width: b.offsetWidth }));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(r);
    return () => ro.disconnect();
  }, [active, ids]);

  // Phones: keep the current name in view inside the row, without moving the page.
  useEffect(() => {
    const r = row.current;
    const b = r?.querySelector<HTMLElement>("[aria-current]");
    if (r && b) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  return (
    <div className="sticky top-2 z-20">
    <GlassBar />
    <nav
      ref={row}
      aria-label="Sections"
      className="relative flex gap-1 overflow-x-auto rounded-full p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {pill && (
        <motion.span
          data-pill
          aria-hidden
          className="pointer-events-none glass-bead absolute inset-y-1.5 left-0 rounded-full"
          initial={{ ...pill, opacity: 0 }}
          animate={{ ...pill, opacity: active ? 1 : 0 }}
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 38, opacity: { duration: 0.15 } }}
        />
      )}
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-current={active === i.id ? "true" : undefined}
          onClick={() => {
            clicked.current = i.id;
            setActive(i.id); // a side-by-side section may need no scroll
            startJump.current();
            jumpTo(i.id);
          }}
          className={`relative min-h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors lg:flex-1 ${active === i.id ? "text-[#1d4fb8]" : "text-foreground/75 hover:text-foreground"}`}
        >
          <span className="relative">{i.label}</span>
        </button>
      ))}
    </nav>
    </div>
  );
}
