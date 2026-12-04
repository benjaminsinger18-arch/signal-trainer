"use client";

// "Find your fit": separate from the ranker. Its answers stay in this browser tab and go only
// to /api/fit; nothing here touches a grade.
import { useEffect, useState } from "react";
import { ArrowLeft, Compass } from "lucide-react";
import { ShimmerButton } from "@/components/shimmer-button";
import { TextShimmer } from "@/components/text-shimmer";
import { AGES, EDUCATION, MOVE, SALARY, SLIDERS, WORK, answered, type FitAnswers, type FitPick, type FitResult } from "@/lib/fit";
import { INDUSTRIES, LOCATIONS } from "@/lib/targets";

const KEY = "signal-check-fit";

function Pill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-8 cursor-pointer rounded-md border px-2.5 text-[13px] transition-colors ${
        active ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:border-input hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="pb-1 text-sm font-medium">{label}</legend>
      {children}
    </fieldset>
  );
}

const input = "min-h-9 w-full rounded-md border border-border bg-transparent px-2.5 text-sm outline-none focus:border-foreground";

function industryLabel(id: string) {
  return INDUSTRIES.find((i) => i.id === id)?.label ?? id;
}

function PickCard({ p, top }: { p: FitPick; top?: boolean }) {
  return (
    <div className={`space-y-3 rounded-xl border p-5 ${top ? "border-foreground" : "border-border"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          {top && <p className="pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Best fit</p>}
          <p className={`font-semibold tracking-tight ${top ? "text-2xl" : "text-lg"}`}>{p.job}</p>
          <p className="text-sm text-muted-foreground">
            {industryLabel(p.industryId)} · {p.city}
          </p>
        </div>
        <div className="text-right">
          <p className={`font-semibold tabular-nums ${top ? "text-3xl" : "text-xl"}`}>{p.fit}%</p>
          <p className="text-xs text-muted-foreground">fit</p>
        </div>
      </div>
      {top ? (
        <ul className="list-disc space-y-1 pl-5 text-[15px] marker:text-muted-foreground">
          {p.why.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">{p.why[0]}</p>
      )}
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Tradeoff:</span> {p.tradeoff}
      </p>
    </div>
  );
}

export function FitFinder({ onBack }: { onBack: () => void }) {
  const [a, setA] = useState<FitAnswers>({});
  const [result, setResult] = useState<FitResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Answers survive going back to grading, for this tab only.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setA(JSON.parse(saved));
      const r = sessionStorage.getItem(`${KEY}-result`);
      if (r) setResult(JSON.parse(r));
    } catch {}
  }, []);
  const set = (patch: Partial<FitAnswers>) =>
    setA((prev) => {
      const next = { ...prev, ...patch };
      try {
        sessionStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  const toggle = <T extends string>(list: T[] | undefined, v: T) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v]);
  const select = <T extends string>(value: T | undefined, options: readonly T[], onChange: (v: T | undefined) => void, label: string) => (
    <select aria-label={label} value={value ?? ""} onChange={(e) => onChange((e.target.value || undefined) as T | undefined)} className={input}>
      <option value="">Skip</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );

  const count = answered(a);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/fit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(a) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
      setResult(data);
      try {
        sessionStorage.setItem(`${KEY}-result`, JSON.stringify(data));
      } catch {}
      setTimeout(() => document.getElementById("fit-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 pb-24 pt-8 sm:pt-10 lg:pt-7">
      <button type="button" onClick={onBack} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Back to grading
      </button>
      <header className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <Compass className="size-4" aria-hidden /> Separate from your grade
        </p>
        <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">Find your fit.</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Tell us what you want from work. We&apos;ll suggest an industry, a job and a city. Answer as much or as little as you like (at least 3).
        </p>
      </header>

      <section className="grid gap-8 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-7 lg:grid-cols-2 lg:gap-10">
        <div className="space-y-6">
          <h2 className="font-semibold tracking-tight">About you</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Age">{select(a.age, AGES, (v) => set({ age: v }), "Age")}</Field>
            <Field label="Education">{select(a.education, EDUCATION, (v) => set({ education: v }), "Education")}</Field>
            <Field label="Field of study or background">
              <input aria-label="Field of study or background" value={a.field ?? ""} maxLength={120} onChange={(e) => set({ field: e.target.value })} placeholder="e.g. Economics" className={input} />
            </Field>
            <Field label="Where you live now">
              <input aria-label="Where you live now" value={a.city ?? ""} maxLength={80} onChange={(e) => set({ city: e.target.value })} placeholder="e.g. Columbus, OH" className={input} />
            </Field>
          </div>
          <Field label="Open to moving?">
            <div className="flex flex-wrap gap-1.5">
              {MOVE.map((m) => (
                <Pill key={m} label={m} active={a.move === m} onClick={() => set({ move: a.move === m ? undefined : m })} />
              ))}
            </div>
          </Field>

          <h2 className="pt-2 font-semibold tracking-tight">Goals</h2>
          <Field label="Salary you're aiming for in about 5 years">{select(a.salary, SALARY, (v) => set({ salary: v }), "Salary goal")}</Field>
          <Field label="Where you'd like to live">
            <div className="flex flex-wrap gap-1.5">
              {["Anywhere", ...LOCATIONS].map((l) => (
                <Pill key={l} label={l} active={!!a.places?.includes(l)} onClick={() => set({ places: toggle(a.places, l) })} />
              ))}
            </div>
          </Field>
          <Field label="What kind of work do you enjoy?">
            <div className="flex flex-wrap gap-1.5">
              {WORK.map((w) => (
                <Pill key={w} label={w} active={!!a.work?.includes(w)} onClick={() => set({ work: toggle(a.work, w) })} />
              ))}
            </div>
          </Field>
        </div>

        <div className="space-y-6">
          <h2 className="font-semibold tracking-tight">How you like to work</h2>
          <div className="space-y-5">
            {SLIDERS.map((s) => {
              const v = a.style?.[s.key];
              return (
                <div key={s.key} className="space-y-1.5">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className={v && v < 3 ? "font-medium" : "text-muted-foreground"}>{s.left}</span>
                    <span className={v && v > 3 ? "font-medium" : "text-muted-foreground"}>{s.right}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={v ?? 3}
                      aria-label={`${s.left} or ${s.right}`}
                      onChange={(e) => set({ style: { ...a.style, [s.key]: Number(e.target.value) } })}
                      className={`w-full accent-foreground ${v ? "" : "opacity-40"}`}
                    />
                    {v ? (
                      <button
                        type="button"
                        onClick={() => {
                          const rest = { ...a.style };
                          delete rest[s.key];
                          set({ style: rest });
                        }}
                        className="shrink-0 cursor-pointer text-xs text-muted-foreground hover:text-foreground"
                      >
                        Clear
                      </button>
                    ) : (
                      <span className="w-[34px] shrink-0 text-xs text-muted-foreground">Skip</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <h2 className="pt-2 font-semibold tracking-tight">What drives you</h2>
          <Field label="What are you passionate about?">
            <textarea
              aria-label="What are you passionate about?"
              value={a.passions ?? ""}
              maxLength={600}
              rows={3}
              onChange={(e) => set({ passions: e.target.value })}
              placeholder="Sports analytics, climate, building things people use..."
              className={`${input} resize-none py-2`}
            />
          </Field>
          <Field label="Anything else?">
            <textarea
              aria-label="Anything else?"
              value={a.other ?? ""}
              maxLength={600}
              rows={2}
              onChange={(e) => set({ other: e.target.value })}
              placeholder="Want to be near family, hate cold weather, want to start a company someday..."
              className={`${input} resize-none py-2`}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-3">
            <ShimmerButton type="button" onClick={submit} disabled={count < 3 || loading} className="disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? "Thinking..." : "Find my fit"}
            </ShimmerButton>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {loading ? <TextShimmer>Matching your answers to industries, jobs and cities</TextShimmer> : count < 3 ? `${count} of 3 answered` : `${count} answered`}
            </p>
          </div>
          {error && (
            <p role="alert" className="text-sm text-pen">
              {error}
            </p>
          )}
        </div>
      </section>

      {result && (
        <section id="fit-result" className="scroll-mt-8 space-y-4">
          <PickCard p={result.top} top />
          {result.alternates.length > 0 && (
            <>
              <h2 className="pt-2 font-semibold tracking-tight">Also worth a look</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {result.alternates.map((p, i) => (
                  <PickCard key={i} p={p} />
                ))}
              </div>
            </>
          )}
          <p className="text-sm text-muted-foreground">
            Suggestions from your answers, not a grade. {count < 8 ? "Answer more questions for a sharper match. " : ""}Salary notes are rough. To see how ready you are, go back and grade your resume for one of these.
          </p>
        </section>
      )}
    </div>
  );
}
