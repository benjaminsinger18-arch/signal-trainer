"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { jumpTo } from "@/lib/jump";

// Sticky row of section names over the results. The pill slides to the section on screen.
export function SectionJump({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState("");
  const clicked = useRef("");
  const row = useRef<HTMLElement>(null);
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
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);

  // Phones: keep the current name in view inside the row, without moving the page.
  useEffect(() => {
    const r = row.current;
    const b = r?.querySelector<HTMLElement>("[aria-current]");
    if (r && b) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  return (
    <nav
      ref={row}
      aria-label="Sections"
      className="sticky top-2 z-20 flex gap-1 overflow-x-auto rounded-full border border-white/80 bg-white/90 p-1 shadow-sm backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-current={active === i.id ? "true" : undefined}
          onClick={() => {
            clicked.current = i.id;
            setActive(i.id); // a side-by-side section may need no scroll
            jumpTo(i.id);
          }}
          className={`relative min-h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 text-sm transition-colors lg:flex-1 ${active === i.id ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          {active === i.id && (
            <motion.span layoutId="section-jump" className="absolute inset-0 rounded-full bg-[#2e6be6]/12" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
          )}
          <span className="relative">{i.label}</span>
        </button>
      ))}
    </nav>
  );
}
