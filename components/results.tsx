"use client";

import {
  ArrowRight, Award, BadgeAlert, Camera, CircleCheck, Contact, Eye, FileText, Hash, Heading, Image as ImageIcon, LayoutList,
  Link2, Maximize, Megaphone, MessageSquareWarning, Mic, Rss, Ruler, ScrollText, Star, User, Users, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";

// One icon and color per check, so rows tell apart at a glance.
const CHECK_ICON: Record<string, [LucideIcon, string]> = {
  "Action verbs": [Zap, "bg-amber-100 text-amber-600"],
  Numbers: [Hash, "bg-blue-100 text-blue-600"],
  "Weak phrases": [MessageSquareWarning, "bg-orange-100 text-orange-600"],
  Buzzwords: [Megaphone, "bg-pink-100 text-pink-600"],
  Length: [FileText, "bg-slate-200 text-slate-600"],
  "Space use": [Maximize, "bg-teal-100 text-teal-600"],
  Structure: [LayoutList, "bg-indigo-100 text-indigo-600"],
  Contact: [Contact, "bg-cyan-100 text-cyan-700"],
  "Bullet length": [Ruler, "bg-lime-100 text-lime-700"],
  "First person": [User, "bg-violet-100 text-violet-600"],
  Headline: [Heading, "bg-sky-100 text-sky-600"],
  "Above the fold": [Eye, "bg-emerald-100 text-emerald-600"],
  "About length": [ScrollText, "bg-indigo-100 text-indigo-600"],
  Voice: [Mic, "bg-violet-100 text-violet-600"],
  Skills: [Wrench, "bg-amber-100 text-amber-700"],
  "Custom URL": [Link2, "bg-cyan-100 text-cyan-700"],
  Photo: [Camera, "bg-rose-100 text-rose-600"],
  Banner: [ImageIcon, "bg-fuchsia-100 text-fuchsia-600"],
  Featured: [Star, "bg-yellow-100 text-yellow-600"],
  Recommendations: [Award, "bg-orange-100 text-orange-600"],
  Connections: [Users, "bg-blue-100 text-blue-600"],
  "Recent posts": [Rss, "bg-red-100 text-red-500"],
  "Open to Work": [BadgeAlert, "bg-red-100 text-red-600"],
  "Whole page": [FileText, "bg-slate-200 text-slate-600"],
};
import { CopyButton } from "./copy-button";
import { AiHandoff } from "./ai-handoff";
import { UNKNOWN_STAGE } from "@/lib/stage";
import type { Grade, LinkedInGrade } from "@/lib/schema";
import type { HistoryEntry } from "@/lib/history";
import { CHECKS_WEIGHT, PILLARS as BY_MODE, pillarOf } from "@/lib/pillars";
import type { Place } from "@/lib/linkedin";
import { GradeMark, ScoreBar, scoreColor } from "./score-gauge";

const PLACES: { key: Place; label: string }[] = [
  { key: "headline", label: "Headline" },
  { key: "about", label: "About" },
  { key: "experience", label: "Experience" },
  { key: "skills", label: "Skills" },
];

const DOT = { good: "var(--pass)", ok: "var(--warn)", bad: "var(--pen)" } as const;

// "strong junior Finance major (graduating May 2028)", "strong Finance major, 3 years out of school".
// "top-10% sophomore Finance major at State University (graduating May 2029), with 2 internships".
function peerPhrase(b: { stage?: string; major?: string; school?: string; experience?: string }) {
  const m = b.major ? `${b.major} major` : "candidate";
  const at = b.school ? ` at ${b.school}` : "";
  const st = b.stage ?? "";
  const inSchool = st.match(/^College (senior|junior|sophomore|freshman), (graduating .+)$/);
  const who = inSchool
    ? `${inSchool[1]} ${m}${at} (${inSchool[2]})`
    : st === "Recent graduate"
    ? `recent ${b.major ? `${b.major} graduate` : "graduate"}${at}`
    : /out of school$/.test(st)
    ? `${m}${at}, ${st}`
    : `early-career ${m}${at}`;
  return `top-10% ${who}${b.experience ? `, with ${b.experience.replace(/, one current$/, "")}` : ""}`;
}

// Shown wherever nothing needs to change.
function NoChanges() {
  return (
    <p className="flex items-center gap-1.5 text-sm font-medium text-pass">
      <CircleCheck className="size-4" aria-hidden /> No changes needed
    </p>
  );
}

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

function Score({ value }: { value: number }) {
  return (
    <span className="font-semibold tabular-nums" style={{ color: scoreColor(value) }}>
      {value}
    </span>
  );
}

// LinkedIn only: the headline and the top of About are what most visitors ever read.
function HeadlineSection({ g, dim }: { g: LinkedInGrade; dim: string }) {
  return (
    <div className={dim}>
      <Section title="Headline" note="Max 220 characters. Role first.">
        {g.headline.keep ? (
          <>
            <p className="font-medium leading-relaxed">{g.headline.current}</p>
            <NoChanges />
          </>
        ) : (
          <>
            {g.headline.current && <p className="text-sm text-muted-foreground line-through decoration-pen/70">{g.headline.current}</p>}
            <p className="text-sm text-pen">{g.headline.problem}</p>
            <ul className="space-y-3">
              {g.headline.options.map((o, i) => (
                <li key={i} className="flex items-start gap-3">
                  <ArrowRight className="mt-1 size-4 shrink-0 text-pass" aria-hidden />
                  <div className="flex-1">
                    <p className="font-medium leading-relaxed">{o.text}</p>
                    <p className={`text-xs tabular-nums ${o.text.length > 220 ? "text-pen" : "text-muted-foreground"}`}>{o.text.length}/220</p>
                  </div>
                  <CopyButton text={o.text} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
    </div>
  );
}

function AboutSection({ g }: { g: LinkedInGrade }) {
  const a = g.aboutOpening;
  return (
    <Section title="Above the fold" note="What shows before “see more”">
      {a.current && !a.after ? (
        <>
          <p className="leading-relaxed">{a.current}</p>
          {a.keep ? <NoChanges /> : <p className="text-sm text-pen">{a.problem}</p>}
        </>
      ) : (
        <>
          {a.current ? (
            <p className="text-sm text-muted-foreground line-through decoration-pen/70">{a.current}</p>
          ) : (
            <p className="text-sm text-muted-foreground">No About yet.</p>
          )}
          <p className="text-sm text-pen">{a.problem}</p>
          {a.after && (
            <div className="flex items-start gap-3">
              <ArrowRight className="mt-1 size-4 shrink-0 text-pass" aria-hidden />
              <p className="flex-1 font-medium leading-relaxed">{a.after}</p>
              <CopyButton text={a.after} />
            </div>
          )}
        </>
      )}
    </Section>
  );
}

function KeywordsSection({ g }: { g: LinkedInGrade }) {
  if (!g.keywordMap?.length) return null;
  const found = g.keywordMap.filter((k) => k.in.length).length;
  return (
    <Section title="Search terms" note={`${found}/${g.keywordMap.length} on your profile`}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-normal">Term</th>
              {PLACES.map((p) => (
                <th key={p.key} className="px-2 py-2 text-center font-normal">
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {g.keywordMap.map((k) => (
              <tr key={k.term}>
                <td className={`py-2 pr-3 ${k.in.length ? "" : "text-pen"}`}>
                  {k.term}
                </td>
                {PLACES.map((p) => {
                  const hit = k.in.includes(p.key);
                  return (
                    <td key={p.key} className="px-2 py-2 text-center">
                      <span
                        className={`inline-block size-2.5 rounded-full ${hit ? "" : "border border-border"}`}
                        style={hit ? { background: "var(--pass)" } : undefined}
                        aria-label={hit ? `In ${p.label}` : `Not in ${p.label}`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

// A before/after pair: old line struck through, new one ready to copy.
function Change({ before, after }: { before?: string; after: string }) {
  return (
    <div className="space-y-1.5">
      {before && <p className="text-sm text-muted-foreground line-through decoration-pen/70">{before}</p>}
      <div className="flex items-start gap-3">
        <ArrowRight className="mt-1 size-4 shrink-0 text-pass" aria-hidden />
        <p className="flex-1 font-medium leading-relaxed">{after}</p>
        <CopyButton text={after} />
      </div>
    </div>
  );
}

// Since the last run in this browser: what moved, what's fixed, what's still open.
function Progress({ grade, previous, target }: { grade: Grade; previous: HistoryEntry; target: string }) {
  const now = grade.overall.score;
  const d = now - previous.score;
  const checks = grade.craft?.checks ?? [];
  const fixed = checks.filter((c) => c.status === "good" && previous.checks[c.label] && previous.checks[c.label] !== "good").map((c) => c.label);
  const open = checks.filter((c) => !c.info && c.status !== "good" && previous.checks[c.label] && previous.checks[c.label] !== "good").map((c) => c.label);
  // Each part's move in overall points (its change × its weight), rounded so they add up to the total change.
  const parts = BY_MODE[grade.mode ?? "resume"].map((p) => {
    const cur = pillarOf(grade, p.key).score;
    return { name: p.name, raw: ((cur - (previous.pillars[p.key] ?? cur)) * p.weight) / 100 };
  });
  if (grade.craft && previous.craft !== undefined)
    parts.push({ name: "Checks", raw: ((grade.craft.score - previous.craft) * CHECKS_WEIGHT) / 100 });
  const pillars = parts.map((p) => ({ ...p, d: Math.trunc(p.raw) }));
  let left = d - pillars.reduce((s, p) => s + p.d, 0);
  for (const p of [...pillars].sort((a, b) => Math.abs(b.raw - b.d) - Math.abs(a.raw - a.d))) {
    if (left === 0) break;
    const step = Math.sign(left);
    if (Math.sign(p.raw - p.d) === step || p.raw === p.d) continue;
    p.d += step;
    left -= step;
  }
  for (const p of [...pillars].sort((a, b) => Math.abs(b.raw) - Math.abs(a.raw))) {
    if (left === 0) break;
    p.d += Math.sign(left);
    left -= Math.sign(left);
  }
  const moved = pillars.filter((p) => p.d !== 0);
  const when = new Date(previous.at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    <div className="space-y-2 rounded-lg bg-secondary px-4 py-3 text-sm">
      <p>
        <span className="text-muted-foreground">Last time ({when}):</span> <span className="tabular-nums">{previous.score}</span> → <Score value={now} />{" "}
        <span className={`font-semibold tabular-nums ${d > 0 ? "text-pass" : d < 0 ? "text-pen" : "text-muted-foreground"}`}>
          {d > 0 ? `+${d}` : d === 0 ? "no change" : d}
        </span>
        {previous.target && previous.target !== target && (
          <span className="text-muted-foreground"> · last target: {previous.target}</span>
        )}
      </p>
      {moved.length > 0 && (
        <p className="text-muted-foreground">
          {moved.map((p, i) => (
            <span key={p.name}>
              {i > 0 && " · "}
              {p.name} <span className={p.d > 0 ? "text-pass" : "text-pen"}>{p.d > 0 ? `+${p.d}` : p.d}</span>
            </span>
          ))}
        </p>
      )}
      {fixed.length > 0 && <p><span className="font-medium text-pass">Fixed:</span> {fixed.join(", ")}</p>}
      {open.length > 0 && <p><span className="font-medium text-pen">Still open:</span> {open.join(", ")}</p>}
    </div>
  );
}

export function Results({
  grade,
  target,
  retargeting,
  previous,
  profileText,
}: {
  grade: Grade;
  target: string;
  retargeting: boolean;
  previous?: HistoryEntry | null;
  profileText?: string;
}) {
  const you = grade.overall.score;
  const PILLARS = BY_MODE[grade.mode ?? "resume"];
  const li = grade.mode === "linkedin" && "headline" in grade ? grade : null;
  const dim = retargeting ? "pointer-events-none opacity-40 transition-opacity" : "transition-opacity";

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
                  <ScoreBar score={pillarOf(grade, p.key).score} />
                </dd>
                <dd className="text-right">
                  <Score value={pillarOf(grade, p.key).score} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {previous && <Progress grade={grade} previous={previous} target={target} />}

      {/* The three biggest changes, ready to paste */}
      {grade.startHere?.length === 0 && (
        <Section title="Start here">
          <NoChanges />
        </Section>
      )}
      {grade.startHere?.length > 0 && (
        <Section title="Start here" note="Biggest gains first">
          <ol className="space-y-6">
            {grade.startHere.map((s, i) => (
              <li key={i} className="grid grid-cols-[28px_1fr] gap-3">
                <span className="font-hand text-2xl font-bold leading-none text-pen">{i + 1}</span>
                <div className="space-y-2">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">{s.change}</span>
                    <span className="text-xs text-muted-foreground">Raises {s.lifts}</span>
                  </p>
                  <Change before={s.before} after={s.after} />
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <AiHandoff grade={grade} target={target} profileText={profileText} />

      {li && (
        <div className="grid gap-10 lg:grid-cols-2">
          <HeadlineSection g={li} dim={dim} />
          <AboutSection g={li} />
        </div>
      )}

      {/* Pillars */}
      <Section title="Why">
        <div className="divide-y divide-border">
          {PILLARS.map((p) => {
            const g = pillarOf(grade, p.key);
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
              <li key={c.label} className="grid grid-cols-[12px_1fr] gap-x-3 py-3 text-sm sm:grid-cols-[12px_180px_1fr_1fr] sm:items-baseline">
                <span
                  className="mt-1.5 size-2 rounded-full sm:mt-0 sm:self-center"
                  style={{ background: c.info ? "var(--border)" : DOT[c.status] }}
                  aria-label={c.info ? "not scored" : c.status}
                />
                <span className="inline-flex items-center gap-2 font-medium">
                  {c.label}
                  {(() => {
                    const hit = CHECK_ICON[c.label];
                    if (!hit) return null;
                    const [Icon, tone] = hit;
                    return (
                      <span className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md ${tone}`} aria-hidden>
                        <Icon className="size-3.5" strokeWidth={2.25} />
                      </span>
                    );
                  })()}
                </span>
                <span className="col-start-2 tabular-nums text-muted-foreground sm:col-start-auto">{c.value}</span>
                <span className="col-start-2 sm:col-start-auto">
                  {c.tip}
                  {c.status !== "good" && (c.gain ?? 0) >= 0.5 && (
                    <span className="ml-2 whitespace-nowrap text-xs text-muted-foreground">up to +{Math.round(c.gain ?? 0) || 1}</span>
                  )}
                </span>
                {c.info ? null : c.sameAs && c.status !== "good" ? (
                  <p className="col-start-2 mt-1 text-sm text-muted-foreground sm:col-span-3">Fixed by the change under {c.sameAs}.</p>
                ) : c.fix && c.status !== "good" ? (
                  <div className="col-start-2 mt-2 sm:col-span-3">
                    <Change before={c.fix.before} after={c.fix.after} />
                  </div>
                ) : c.examples && c.examples.length > 0 && c.status !== "good" && (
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

      <div className={`space-y-10 ${dim}`}>
        <div className={li ? "grid gap-10 lg:grid-cols-2" : ""}>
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
        {li && <KeywordsSection g={li} />}
        </div>

        <div className="grid gap-10 lg:grid-cols-2">

        {/* Rewrites */}
        <Section title="Rewrites" note={grade.rewrites.length ? (li ? "Experience lines. Fill the brackets" : "Fill the brackets") : undefined}>
          {grade.rewrites.length === 0 && <NoChanges />}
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
          <ol className="space-y-3">
            {grade.roadmap.slice(0, 4).map((r, i) => (
              <li key={i} className="grid grid-cols-[28px_1fr] gap-3">
                <span className="font-hand text-2xl font-bold leading-none text-pen">{i + 1}</span>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{r.action}</span>
                  <span className="text-xs text-muted-foreground">{r.timeframe}</span>
                </p>
              </li>
            ))}
          </ol>
          {grade.stretch?.action && (
            <div className="rounded-md border border-pen/40 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-pen">Bigger goal</p>
              <p className="mt-1 font-medium">{grade.stretch.action}</p>
              {grade.stretch.how && <p className="mt-1 text-sm text-muted-foreground">{grade.stretch.how}</p>}
            </div>
          )}
        </Section>
        </div>
      </div>

      {/* Cut + sections */}
      <div className="grid gap-10 md:grid-cols-2">
        <Section title="Cut">
          {grade.cut.length === 0 && <NoChanges />}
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
      {/* Missing only if the benchmark call failed; the grade still stands. */}
      {grade.benchmark && (
        <Section title="Benchmark" note="Top 10% of people at your point, same target">
          <dl className="grid gap-2.5 text-sm">
            <div className="grid grid-cols-[96px_1fr_32px] items-center gap-3">
              <dt className="text-muted-foreground">Top 10% peer</dt>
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
          {grade.benchmark.stage && (
            <p className="text-sm text-muted-foreground">
              <>
                  Compared with a <span className="font-medium text-foreground">{peerPhrase(grade.benchmark)}</span> aiming for {target}
                  {grade.benchmark.location ? (grade.benchmark.location === "Remote" ? ", remote" : ` in ${grade.benchmark.location}`) : ""}.
                  {grade.benchmark.missing?.length ? (
                    <span className="mt-1 block">
                      Add {grade.benchmark.missing.join(", ")} for a closer match{grade.benchmark.stage === UNKNOWN_STAGE ? " (e.g. “Expected May 2027”)" : ""}.
                    </span>
                  ) : null}
              </>
            </p>
          )}
          <p className="text-sm font-medium">They have, you don&apos;t yet</p>
          <ul className="-mt-2 list-disc space-y-1 pl-5 text-[15px] marker:text-muted-foreground">
            {grade.benchmark.has.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
          {/* Real data behind the bar, with where it came from. */}
          {(grade.benchmark.source || grade.benchmark.marketWhy) && (
            <div className="space-y-1 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
              {grade.benchmark.source && (
                <p>
                  {grade.benchmark.source.text}{" "}
                  <a href={grade.benchmark.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
                    {grade.benchmark.source.source}, {grade.benchmark.source.n} profiles, 2024–26
                  </a>
                </p>
              )}
              {grade.benchmark.marketWhy && grade.benchmark.location && (
                <p>
                  {grade.benchmark.location === "Remote" ? "Remote" : grade.benchmark.location}: {grade.benchmark.marketWhy}.
                </p>
              )}
            </div>
          )}
        </Section>
      )}
    </article>
  );
}
