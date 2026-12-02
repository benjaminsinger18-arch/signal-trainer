// What each score means. Signal and Intelligence are split on purpose:
// Signal = what you did. Intelligence = what you can do.
const ROWS = [
  {
    name: "Signal",
    weight: 22,
    what: "Proof you got results. Numbers, wins, outcomes from real work.",
  },
  {
    name: "Agency",
    weight: 17,
    what: "Things you started that nobody assigned.",
  },
  {
    name: "Ownership",
    weight: 17,
    what: "Outcomes you answered for. Your call, your result.",
  },
  {
    name: "Intelligence",
    weight: 14,
    what: "Proof you're sharp, separate from results. GPA, honors, selective programs, case comps, hard skills.",
  },
  {
    name: "Presentation",
    weight: 10,
    what: "Can a recruiter scan it in 6 seconds. One page, verbs first, best stuff on top.",
  },
];

export function HowGraded() {
  return (
    <section id="how" className="mt-16 scroll-mt-8 space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">How it&apos;s graded</h2>
        <p className="text-muted-foreground">
          Signal = what you did. Intelligence = what you can do. Recruiters read both, separately.
        </p>
      </div>

      <div className="divide-y divide-border rounded-2xl border border-border bg-card">
        {ROWS.map((r) => (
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
            <p className="text-sm text-muted-foreground sm:mt-1">20% of grade</p>
          </div>
          <p className="leading-relaxed">
            Counted by rules, not AI. Action verbs, numbers per bullet, weak phrases, buzzwords, length, sections, contact.
            Same resume, same count, every time.
          </p>
        </div>
      </div>
    </section>
  );
}
