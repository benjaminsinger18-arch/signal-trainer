import { CHECKS_WEIGHT, CHECKS_WHAT, PILLARS, type Mode } from "@/lib/pillars";

// What each score means, for whichever tab is open.
const INTRO: Record<Mode, string> = {
  resume: "Signal = what you did. Intelligence = what you can do. Recruiters read both, separately.",
  linkedin:
    "A LinkedIn isn't a resume. Recruiters search it, most visitors only read the headline and the top of About, and a photo or a recommendation counts. So it gets its own grade.",
};

export function HowGraded({ mode }: { mode: Mode }) {
  return (
    <section id="how" className="mt-16 scroll-mt-8 space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">How {mode === "linkedin" ? "a LinkedIn" : "a resume"} is graded</h2>
        <p className="text-muted-foreground">{INTRO[mode]}</p>
      </div>

      <div className="divide-y divide-border rounded-2xl border border-border bg-card">
        {PILLARS[mode].map((r) => (
          <div key={r.name} className="grid gap-3 p-5 sm:grid-cols-[160px_1fr] sm:gap-6 sm:p-6">
            <div className="flex items-baseline justify-between sm:block">
              <p className="font-semibold">{r.name}</p>
              <p className="text-sm text-muted-foreground sm:mt-1">{r.weight}% of grade</p>
            </div>
            <p className="leading-relaxed">{r.what}</p>
          </div>
        ))}
        <div className="grid gap-3 p-5 sm:grid-cols-[160px_1fr] sm:gap-6 sm:p-6">
          <div className="flex items-baseline justify-between sm:block">
            <p className="font-semibold">Checks</p>
            <p className="text-sm text-muted-foreground sm:mt-1">{CHECKS_WEIGHT}% of grade</p>
          </div>
          <p className="leading-relaxed">{CHECKS_WHAT[mode]}</p>
        </div>
      </div>
    </section>
  );
}
