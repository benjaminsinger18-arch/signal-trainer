"use client";

import { motion } from "motion/react";
import { ArrowRight, Copy, Check, Scissors, Flame, Crown } from "lucide-react";
import { useState } from "react";
import type { Grade } from "@/lib/schema";
import { ScoreBar, ScoreGauge, scoreColor } from "./score-gauge";

const PILLARS = [
  { key: "signal", name: "Signal", blurb: "Would a recruiter stop on this line?" },
  { key: "agency", name: "Agency", blurb: "Things you started that nobody assigned." },
  { key: "ownership", name: "Ownership", blurb: "Outcomes you answered for." },
] as const;

function Section({ title, kicker, children, delay = 0 }: { title: string; kicker?: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
      className="space-y-4"
    >
      <div>
        {kicker && <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{kicker}</p>}
        <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      </div>
      {children}
    </motion.section>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-border bg-card/70 p-5 backdrop-blur ${className}`}>{children}</div>;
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
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
      aria-label="Copy rewrite"
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {done ? "Copied" : "Copy"}
    </button>
  );
}

export function Results({ grade, target, retargeting }: { grade: Grade; target: string; retargeting: boolean }) {
  const pillarAvg = Math.round((grade.signal.score + grade.agency.score + grade.ownership.score) / 3);

  return (
    <div className="space-y-14">
      {/* Verdict */}
      <Section title={grade.overall.verdict} kicker="What a recruiter thinks in six seconds">
        <Card className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-5">
            <div
              className="font-heading text-6xl font-bold leading-none sm:text-7xl"
              style={{ color: scoreColor(grade.overall.score) }}
            >
              {grade.overall.grade}
            </div>
            <ScoreGauge score={grade.overall.score} label="overall" />
          </div>
          <div className="grid w-full flex-1 gap-3">
            {PILLARS.map((p) => (
              <div key={p.key} className="grid grid-cols-[90px_1fr_36px] items-center gap-3 text-sm">
                <span className="font-medium">{p.name}</span>
                <ScoreBar score={grade[p.key].score} />
                <span className="text-right font-mono tabular-nums">{grade[p.key].score}</span>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      {/* Pillars */}
      <Section title="Signal, agency, ownership" kicker="The three scores" delay={0.05}>
        <div className="grid gap-4 md:grid-cols-3">
          {PILLARS.map((p) => {
            const g = grade[p.key];
            return (
              <Card key={p.key} className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-xl font-semibold">{p.name}</h3>
                    <p className="text-xs text-muted-foreground">{p.blurb}</p>
                  </div>
                  <ScoreGauge score={g.score} size={72} />
                </div>
                <p className="text-sm leading-relaxed">{g.why}</p>
                {g.evidence.length > 0 && (
                  <ul className="space-y-1.5">
                    {g.evidence.slice(0, 3).map((e, i) => (
                      <li key={i} className="border-l-2 border-border pl-3 text-xs italic text-muted-foreground">
                        &ldquo;{e}&rdquo;
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      </Section>

      <div className={retargeting ? "pointer-events-none opacity-40 transition-opacity" : "transition-opacity"}>
        <div className="space-y-14">
          {/* Target fit */}
          <Section title={`Aimed at: ${target}`} kicker={`Target fit ${grade.targetFit.score}/100`} delay={0.1}>
            <Card className="space-y-4">
              <ScoreBar score={grade.targetFit.score} />
              <p className="leading-relaxed">{grade.targetFit.summary}</p>
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">Missing proof</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {grade.targetFit.gaps.map((g, i) => (
                    <li key={i} className="rounded-lg bg-secondary px-3 py-2 text-sm">
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </Section>

          {/* Rewrites */}
          <Section title="Rewrite these lines" kicker="Copy, fill in the brackets, paste" delay={0.15}>
            <div className="space-y-3">
              {grade.rewrites.map((r, i) => (
                <Card key={i} className="space-y-3">
                  <p className="text-sm text-muted-foreground line-through decoration-flesh/70">{r.before}</p>
                  <div className="flex items-start gap-3">
                    <ArrowRight className="mt-1 size-4 shrink-0 text-rind" />
                    <p className="flex-1 font-medium leading-relaxed">{r.after}</p>
                    <CopyButton text={r.after} />
                  </div>
                  <p className="text-xs text-muted-foreground">{r.why}</p>
                </Card>
              ))}
            </div>
          </Section>

          {/* Roadmap */}
          <Section title="Go do these" kicker="New proof for this target" delay={0.2}>
            <ol className="space-y-3">
              {grade.roadmap.map((r, i) => (
                <Card key={i} className="flex gap-4">
                  <span className="font-heading text-3xl font-bold leading-none text-flesh">{i + 1}</span>
                  <div className="space-y-1">
                    <p className="font-medium">{r.action}</p>
                    <p className="text-sm text-muted-foreground">
                      <span className="font-mono text-pith">{r.timeframe}</span> · {r.proves}
                    </p>
                  </div>
                </Card>
              ))}
            </ol>
          </Section>
        </div>
      </div>

      {/* Cut + sections */}
      <div className="grid gap-8 md:grid-cols-2">
        <Section title="Delete these" kicker="Free space" delay={0.25}>
          <Card>
            <ul className="space-y-2">
              {grade.cut.map((c, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <Scissors className="mt-0.5 size-4 shrink-0 text-flesh" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
        <Section title="Section by section" kicker="One fix each" delay={0.3}>
          <Card className="space-y-4">
            {grade.sections.map((s, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{s.name}</span>
                  <span className="font-mono tabular-nums text-muted-foreground">{s.score}</span>
                </div>
                <ScoreBar score={s.score} />
                <p className="text-xs text-muted-foreground">{s.fix}</p>
              </div>
            ))}
          </Card>
        </Section>
      </div>

      {/* Ben Benchmark */}
      <Section title="The Ben Benchmark" kicker="Every profile gets compared to the guy who built this" delay={0.35}>
        <Card className="space-y-6 border-flesh/30 bg-gradient-to-br from-flesh/10 via-card/70 to-rind/10">
          <div className="grid gap-3 text-sm">
            <div className="grid grid-cols-[60px_1fr_36px] items-center gap-3">
              <span className="font-medium">Ben</span>
              <ScoreBar score={100} color="var(--rind)" />
              <span className="text-right font-mono">100</span>
            </div>
            <div className="grid grid-cols-[60px_1fr_36px] items-center gap-3">
              <span className="font-medium">Sam</span>
              <ScoreBar score={pillarAvg} />
              <span className="text-right font-mono">{pillarAvg}</span>
            </div>
          </div>
          <ul className="space-y-4">
            {grade.benBenchmark.roast.map((r, i) => (
              <li key={i} className="space-y-1">
                <p className="flex gap-2 font-medium">
                  <Flame className="mt-0.5 size-4 shrink-0 text-flesh" />
                  {r.jab}
                </p>
                <p className="pl-6 text-sm text-muted-foreground">Fix: {r.fix}</p>
              </li>
            ))}
          </ul>
          <div className="rounded-xl border border-rind/30 bg-rind/5 p-4">
            <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-rind">
              <Crown className="size-4" /> On Ben
            </p>
            <p className="leading-relaxed">{grade.benBenchmark.hype}</p>
          </div>
        </Card>
      </Section>
    </div>
  );
}
