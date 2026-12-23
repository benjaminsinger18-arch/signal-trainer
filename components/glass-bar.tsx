"use client";

import { useEffect, useId, useRef, useState } from "react";

// Liquid glass for a bar that rides over moving content: the browser itself bends what is behind
// it (an SVG displacement map as the backdrop filter), so scrolling stays smooth. Only Chromium
// can do that; everywhere else it is frosted glass with the same light on the rim.
const BEZEL = 16; // px from the rim over which the glass bends
const BEND = 34; // px the very edge is pulled inwards

// Red and green carry how far each pixel is moved sideways and up or down; 128 is not at all.
function bendMap(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(w, h);
  const r = h / 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // The pill's middle line; the way out from it is the way the glass slopes.
      const dx = x + 0.5 - Math.max(r, Math.min(w - r, x + 0.5));
      const dy = y + 0.5 - r;
      const len = Math.hypot(dx, dy) || 1;
      const t = Math.max(0, Math.min(1, 1 - (r - len) / BEZEL));
      const pull = 1 - Math.sqrt(1 - t * t); // a round bevel
      const i = (y * w + x) * 4;
      img.data[i] = 128 - (dx / len) * pull * 127;
      img.data[i + 1] = 128 - (dy / len) * pull * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export function GlassBar() {
  const id = `glass-bar-${useId().replace(/[^a-z0-9]/gi, "")}`;
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ w: number; h: number; href: string } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !/Chrom(e|ium)\//.test(navigator.userAgent)) return;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w && h) setMap((m) => (m?.w === w && m.h === h ? m : { w, h, href: bendMap(w, h) }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const filter = map?.href ? `url(#${id})` : "blur(10px) saturate(1.6)";
  return (
    <>
      {map?.href && (
        <svg className="absolute size-0" aria-hidden>
          <filter id={id} x="0" y="0" width={map.w} height={map.h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="soft" />
            <feImage href={map.href} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="soft" in2="map" scale={BEND * 2} xChannelSelector="R" yChannelSelector="G" result="bent" />
            <feColorMatrix in="bent" type="saturate" values="1.7" result="vivid" />
            {/* The panel's text comes in on nothing: without a sheet under it the sharp page shows through too. */}
            <feFlood floodColor="#f7f9fd" result="sheet" />
            <feMerge>
              <feMergeNode in="sheet" />
              <feMergeNode in="vivid" />
            </feMerge>
          </filter>
        </svg>
      )}
      <div ref={ref} aria-hidden data-bent={map?.href ? "" : undefined} className="glass-bar pointer-events-none absolute inset-0 rounded-full" style={{ backdropFilter: filter, WebkitBackdropFilter: filter }} />
    </>
  );
}
