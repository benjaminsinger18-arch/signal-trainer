// What each score means. Signal and Intelligence are split on purpose:
// Signal = what you did. Intelligence = what you can do.
const ROWS = [
  {
    name: "Signal",
    weight: 22,
    what: "Proof you got results. Numbers, wins, outcomes from real work.",
    yes: "Booked 42 meetings, $310K pipeline in 10 weeks.",
    no: "A 3.8 GPA. That's Intelligence.",
  },
  {
    name: "Agency",
    weight: 17,
    what: "Things you started that nobody assigned.",
    yes: "Started a sneaker resale business. $8K revenue.",
    no: "Joined the finance club.",
  },
  {
    name: "Ownership",
    weight: 17,
    what: "Outcomes you answered for. Your call, your result.",
    yes: "Owned onboarding for 30 clients. Cut churn 12%.",
    no: "Assisted with. Helped. Supported.",
  },
  {
    name: "Intelligence",
    weight: 14,
    what: "Proof you're sharp, separate from results. GPA, honors, selective programs, case comps, hard skills.",
    yes: "3.8 GPA. 1st of 40, case competition. Built a DCF in Excel.",
    no: "Fast learner. Booked 42 meetings. That's Signal.",
  },
  {
    name: "Presentation",
    weight: 10,
    what: "Can a recruiter scan it in 6 seconds. One page, verbs first, best stuff on top.",
    yes: "Same date format everywhere. One line per bullet.",
    no: "Objective statement. Microsoft Office as a skill.",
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
            <div className="space-y-2.5">
              <p className="leading-relaxed">{r.what}</p>
              <p className="flex gap-2 text-sm">
                <span className="w-9 shrink-0 font-semibold text-pass">Yes</span>
                <span>{r.yes}</span>
              </p>
              <p className="flex gap-2 text-sm">
                <span className="w-9 shrink-0 font-semibold text-pen">No</span>
                <span className="text-muted-foreground">{r.no}</span>
              </p>
            </div>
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
