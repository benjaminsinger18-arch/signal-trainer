"use client";

import { ArrowRight, Copy, Check } from "lucide-react";
import { useState } from "react";
import type { Grade } from "@/lib/schema";
import { GradeMark, ScoreBar, scoreColor } from "./score-gauge";

const PILLARS = [
  { key: "signal", name: "Signal" },
  { key: "agency", name: "Agency" },
  { key: "ownership", name: "Ownership" },
  { key: "intelligence", name: "Intelligence" },
  { key: "presentation", name: "Presentation" },
] as const;

const DOT = { good: "var(--pass)", ok: "var(--warn)", bad: "var(--pen)" } as const;

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-border pt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 text-xs text-muted-foreground transition-colors hover:border-input hover:text-foreground"
    >
      {done ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {done ? "Copied" : "Copy"}
    </button>
  );
}

function Score({ value }: { value: number }) {
  return (
    <span className="font-semibold tabular-nums" style={{ color: scoreColor(value) }}>
      {value}
    </span>
  );
}

export function Results({ grade, target, retargeting }: { grade: Grade; target: string; retargeting: boolean }) {
  const you = grade.overall.score;

  return (
    <article className="space-y-10 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-10">
      {/* Verdict */}
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <GradeMark grade={grade.overall.grade} score={grade.overall.score} />
        <div className="space-y-5">
          <p className="text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">{grade.overall.verdict}</p>
          <dl className="grid gap-2.5">
            {PILLARS.map((p) => (
              <div key={p.key} className="grid grid-cols-[96px_1fr_32px] items-center gap-3 text-sm">
                <dt className="text-muted-foreground">{p.name}</dt>
                <dd>
                  <ScoreBar score={grade[p.key].score} />
                </dd>
                <dd className="text-right">
                  <Score value={grade[p.key].score} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Pillars */}
      <Section title="Why">
        <div className="divide-y divide-border">
          {PILLARS.map((p) => {
            const g = grade[p.key];
            return (
              <div key={p.key} className="grid gap-2 py-5 first:pt-0 md:grid-cols-[140px_1fr] md:gap-6">
                <p className="flex items-baseline justify-between text-sm md:flex-col md:justify-start md:gap-1">
                  <span className="font-semibold">{p.name}</span>
                  <Score value={g.score} />
                </p>
                <div className="space-y-2">
                  <p className="text-[15px] leading-relaxed">{g.why}</p>
                  {g.evidence.slice(0, 2).map((e, i) => (
                    <p key={i} className="border-l-2 border-pen/40 pl-3 text-sm text-muted-foreground">
                      &ldquo;{e}&rdquo;
                    </p>
                  ))}
                  {g.fix && (
                    <p className="flex items-start gap-2 text-sm font-medium">
                      <ArrowRight className="mt-0.5 size-4 shrink-0 text-pass" aria-hidden />
                      {g.fix}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Rule checks: counted, not guessed */}
      {grade.craft && (
        <Section title="Checks" note={`Craft ${grade.craft.score}/100`}>
          <ul className="divide-y divide-border">
            {grade.craft.checks.map((c) => (
              <li key={c.label} className="grid grid-cols-[12px_1fr] gap-x-3 py-3 text-sm sm:grid-cols-[12px_120px_1fr_1fr] sm:items-baseline">
                <span className="mt-1.5 size-2 rounded-full sm:mt-0 sm:self-center" style={{ background: DOT[c.status] }} aria-label={c.status} />
                <span className="font-medium">{c.label}</span>
                <span className="col-start-2 tabular-nums text-muted-foreground sm:col-start-auto">{c.value}</span>
                <span className="col-start-2 sm:col-start-auto">{c.tip}</span>
                {c.examples && c.examples.length > 0 && c.status !== "good" && (
                  <ul className="col-start-2 mt-2 space-y-1 sm:col-span-3">
                    {c.examples.map((e, i) => (
                      <li key={i} className="border-l-2 border-pen/40 pl-3 text-muted-foreground">
                        {e}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className={retargeting ? "pointer-events-none space-y-10 opacity-40 transition-opacity" : "space-y-10 transition-opacity"}>
        {/* Target fit */}
        <Section title={target} note={`Fit ${grade.targetFit.score}/100`}>
          <ScoreBar score={grade.targetFit.score} />
          <p className="leading-relaxed">{grade.targetFit.summary}</p>
          <ul className="space-y-2">
            {grade.targetFit.gaps.map((g, i) => (
              <li key={i} className="rounded-md bg-secondary px-3 py-2 text-sm">
                {g}
              </li>
            ))}
          </ul>
        </Section>

        {/* Rewrites */}
        <Section title="Rewrites" note="Fill the brackets">
          <ul className="space-y-6">
            {grade.rewrites.map((r, i) => (
              <li key={i} className="space-y-2">
                <p className="text-sm text-muted-foreground line-through decoration-pen/70">{r.before}</p>
                <p className="text-sm text-pen">{r.problem}</p>
                <div className="flex items-start gap-3">
                  <ArrowRight className="mt-1 size-4 shrink-0 text-pass" aria-hidden />
                  <p className="flex-1 font-medium leading-relaxed">{r.after}</p>
                  <CopyButton text={r.after} />
                </div>
              </li>
            ))}
          </ul>
        </Section>

        {/* Roadmap: a real sequence, so it's numbered */}
        <Section title="Do next">
          <ol className="space-y-4">
            {grade.roadmap.map((r, i) => (
              <li key={i} className="grid grid-cols-[28px_1fr] gap-3">
                <span className="font-hand text-2xl font-bold leading-none text-pen">{i + 1}</span>
                <div>
                  <p className="font-medium">{r.action}</p>
                  {r.how && <p className="mt-1 text-[15px] leading-relaxed">{r.how}</p>}
                  <p className="mt-1 text-sm text-muted-foreground">
                    {r.timeframe}. {r.proves}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      </div>

      {/* Cut + sections */}
      <div className="grid gap-10 md:grid-cols-2">
        <Section title="Cut">
          <ul className="space-y-2">
            {grade.cut.map((c, i) => (
              <li key={i} className="text-sm">
                <span className="line-through decoration-pen decoration-2">{c.text}</span>
                <span className="block text-muted-foreground">{c.reason}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="By section">
          <ul className="space-y-4">
            {grade.sections.map((s, i) => (
              <li key={i} className="space-y-1.5">
                <p className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{s.name}</span>
                  <Score value={s.score} />
                </p>
                <ScoreBar score={s.score} />
                <p className="text-sm text-muted-foreground">{s.fix}</p>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {/* Benchmark */}
      <Section title="Benchmark" note={`Top hire for ${target}`}>
        <dl className="grid gap-2.5 text-sm">
          <div className="grid grid-cols-[96px_1fr_32px] items-center gap-3">
            <dt className="text-muted-foreground">Top hire</dt>
            <dd>
              <ScoreBar score={grade.benchmark.score} color="var(--foreground)" />
            </dd>
            <dd className="text-right font-semibold tabular-nums">{grade.benchmark.score}</dd>
          </div>
          <div className="grid grid-cols-[96px_1fr_32px] items-center gap-3">
            <dt className="text-muted-foreground">You</dt>
            <dd>
              <ScoreBar score={you} />
            </dd>
            <dd className="text-right">
              <Score value={you} />
            </dd>
          </div>
        </dl>
        <ul className="list-disc space-y-1 pl-5 text-[15px] marker:text-muted-foreground">
          {grade.benchmark.has.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
        <p className="rounded-lg bg-secondary px-4 py-3 text-[15px] leading-relaxed">
          <span className="font-hand text-xl font-bold text-pen">Meanwhile,</span> {grade.benchmark.ben}
        </p>
      </Section>
    </article>
  );
}
