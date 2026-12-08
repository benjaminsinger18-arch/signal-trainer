// Colorful drifting blobs behind every screen. Adapted from the 21st.dev "Background Gradient
// Animation" (designali-in, after Aceternity UI): fixed, behind everything, no pointer blob.
const BLOBS = [
  { color: "37, 99, 235", anim: "animate-bg-1", origin: "center center", opacity: 1 }, // blue
  { color: "6, 182, 212", anim: "animate-bg-2", origin: "calc(50% - 400px)", opacity: 1 }, // cyan
  { color: "139, 92, 246", anim: "animate-bg-3", origin: "calc(50% + 400px)", opacity: 1 }, // violet
  { color: "236, 72, 153", anim: "animate-bg-4", origin: "calc(50% - 200px)", opacity: 0.7 }, // pink
  { color: "250, 204, 21", anim: "animate-bg-5", origin: "calc(50% - 800px) calc(50% + 800px)", opacity: 0.8 }, // amber
];

export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[linear-gradient(40deg,#dbeafe,#fce7f3)]">
      <div className="absolute inset-0 opacity-95 blur-[60px] saturate-150">
        {BLOBS.map((b) => (
          <div
            key={b.color}
            className={`absolute left-[calc(50%-40vmax)] top-[calc(50%-40vmax)] size-[80vmax] mix-blend-multiply ${b.anim}`}
            style={{
              background: `radial-gradient(circle at center, rgba(${b.color}, 0.8) 0, rgba(${b.color}, 0) 50%) no-repeat`,
              transformOrigin: b.origin,
              opacity: b.opacity,
            }}
          />
        ))}
      </div>
    </div>
  );
}
