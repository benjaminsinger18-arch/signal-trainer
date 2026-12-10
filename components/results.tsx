"use client";

import {
  ArrowRight, CircleCheck, Eye, Flag, IdCard, LayoutList, Lightbulb, ListChecks, Mountain, PenLine, Rocket, Scissors, Search,
  Crosshair, Target, Trophy, type LucideIcon,
} from "lucide-react";

import { CopyButton } from "./copy-button";
import { AiHandoff } from "./ai-handoff";
import { UNKNOWN_STAGE } from "@/lib/stage";
import type { Grade, LinkedInGrade } from "@/lib/schema";
import type { HistoryEntry } from "@/lib/history";
import { CHECKS_WEIGHT, SKILLS_SHARE, PILLARS as BY_MODE, pillarOf } from "@/lib/pillars";
import type { KeywordHit, Place } from "@/lib/linkedin";
import { GradeLine, ScoreBar, SignalMeter, scoreColor } from "./score-gauge";
import { inkOf } from "@/lib/ink";
import { quipFor, rankFor } from "@/lib/quips";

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

// Each section gets its own mark and color. Anything not listed is the target section.
const SECTION_ICON: Record<string, [LucideIcon, string]> = {
  Headline: [IdCard, "bg-sky-100 text-sky-600"],
  "Above the fold": [Eye, "bg-emerald-100 text-emerald-600"],
  "Search terms": [Search, "bg-blue-100 text-blue-600"],
  "Start here": [Flag, "bg-amber-100 text-amber-600"],
  Why: [Lightbulb, "bg-yellow-100 text-yellow-600"],
  Checks: [ListChecks, "bg-green-100 text-green-700"],
  Rewrites: [PenLine, "bg-violet-100 text-violet-600"],
  "Do next": [Rocket, "bg-indigo-100 text-indigo-600"],
  Cut: [Scissors, "bg-rose-100 text-rose-600"],
  "By section": [LayoutList, "bg-teal-100 text-teal-600"],
  Benchmark: [Trophy, "bg-orange-100 text-orange-600"],
};

export function SectionMark({ icon: Icon, tone }: { icon: LucideIcon; tone: string }) {
  return (
    <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`} aria-hidden>
      <Icon className="size-4" strokeWidth={2.25} />
    </span>
  );
}

// The sheet's left margin holds each section's name, the way a grader writes in the margin.
export const SHEET_COLS = "lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-x-14";

export function Section({ title, note, mark, children }: { title: string; note?: string; mark?: [LucideIcon, string]; children: React.ReactNode }) {
  const [Icon, tone] = mark ?? SECTION_ICON[title] ?? [Target, "bg-red-100 text-red-600"];
  return (
    <section className={`grid gap-4 border-t border-white/70 pt-8 ${SHEET_COLS}`}>
      <header className="flex items-start gap-3 lg:flex-col lg:gap-2.5">
        <SectionMark icon={Icon} tone={tone} />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold leading-snug tracking-tight">{title}</h2>
          {note && <p className="text-sm leading-snug text-muted-foreground">{note}</p>}
        </div>
      </header>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

// A pillar's name in its own ink.
function PillarTag({ name, mode }: { name: string; mode: "resume" | "linkedin" }) {
  const p = BY_MODE[mode].find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
  if (!p) return <span className="text-xs text-muted-foreground">Raises {name}</span>;
  const { color, icon: Icon } = inkOf(p.key);
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}
    >
      <Icon className="size-3" aria-hidden /> {p.name}
    </span>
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

function KeywordsSection({ g }: { g: { keywordMap?: KeywordHit[]; mode: "resume" | "linkedin" } }) {
  if (!g.keywordMap?.length) return null;
  const li = g.mode === "linkedin";
  const places = li ? PLACES : PLACES.filter((p) => p.key === "experience" || p.key === "skills");
  const found = g.keywordMap.filter((k) => k.in.length).length;
  const missing = g.keywordMap.filter((k) => !k.in.length).map((k) => k.term);
  return (
    <Section
      title={li ? "Search terms" : "Skills"}
      note={li ? `${found}/${g.keywordMap.length} on your profile · ${Math.round(SKILLS_SHARE * 100)}% of Findability` : `${found}/${g.keywordMap.length} on your resume`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-normal">Term</th>
              {places.map((p) => (
                <th key={p.key} className="px-2 py-2 text-center font-normal">
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/70">
            {g.keywordMap.map((k) => (
              <tr key={k.term}>
                <td className={`py-2 pr-3 ${k.in.length ? "" : "text-pen"}`} title={k.proof ? `“${k.proof}”` : undefined}>
                  {k.term}
                </td>
                {places.map((p) => {
                  const hit = k.in.includes(p.key);
                  return (
                    <td key={p.key} className="px-2 py-2 text-center">
                      <span
                        className={`inline-block size-2.5 rounded-full ${hit ? "" : "border border-border"}`}
                        style={hit ? { background: inkOf("findability").color } : undefined}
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
      {missing.length > 0 ? (
        <div className="flex items-start gap-3">
          <ArrowRight className="mt-1 size-4 shrink-0 text-pass" aria-hidden />
          <p className="flex-1 font-medium leading-relaxed">
            Add to Skills, if you use them: {missing.join(", ")}
          </p>
          <CopyButton text={missing.join(", ")} />
        </div>
      ) : (
        <NoChanges />
      )}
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
function Progress({ grade, previous }: { grade: Grade; previous: HistoryEntry }) {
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
  // Fit scales the whole grade: its move is what the scaling took off now vs. last time.
  if (grade.overall.raw !== undefined && previous.raw !== undefined)
    parts.push({ name: "Fit", raw: grade.overall.score - grade.overall.raw - (previous.score - previous.raw) });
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
    <div className={`grid gap-2 text-sm ${SHEET_COLS}`}>
      <p className={`font-hand text-3xl font-bold leading-none ${d > 0 ? "text-pass" : d < 0 ? "text-pen" : "text-muted-foreground"}`}>
        {d > 0 ? `+${d}` : d === 0 ? "±0" : d}
      </p>
      <div className="space-y-2">
      <p>
        <span className="text-muted-foreground">Last time ({when}):</span> <span className="tabular-nums">{previous.score}</span> → <Score value={now} />
      </p>
      {moved.length > 0 && (
        <p className="flex flex-wrap gap-1.5">
          {moved.map((p) => {
            const key = BY_MODE[grade.mode ?? "resume"].find((x) => x.name === p.name)?.key;
            const color = key ? inkOf(key).color : "var(--foreground)";
            return (
              <span
                key={p.name}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}
              >
                {p.name} <span className="tabular-nums">{p.d > 0 ? `+${p.d}` : p.d}</span>
              </span>
            );
          })}
        </p>
      )}
      {fixed.length > 0 && <p><span className="font-medium text-pass">Fixed:</span> {fixed.join(", ")}</p>}
      {open.length > 0 && <p><span className="font-medium text-pen">Still open:</span> {open.join(", ")}</p>}
      </div>
    </div>
  );
}

// A line from his own profile, marked like the teacher would: highlighter for what earns the
// score, red-pen squiggle for what holds it back.
function MarkedLine({ pillar, score, text, bad }: { pillar: string; score: number; text: string; bad: boolean }) {
  const { color, icon: Icon } = inkOf(pillar);
  const name = [...BY_MODE.resume, ...BY_MODE.linkedin].find((p) => p.key === pillar)?.name ?? pillar;
  return (
    <figure className="space-y-1.5">
      <blockquote className="text-[15px] leading-relaxed text-foreground">
        {bad ? (
          <span className="underline decoration-pen decoration-wavy decoration-[1.5px] underline-offset-[5px]">&ldquo;{text}&rdquo;</span>
        ) : (
          <mark
            className="rounded-[3px] px-1 py-0.5 text-foreground [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
            style={{ background: `color-mix(in oklch, ${color} 16%, transparent)` }}
          >
            &ldquo;{text}&rdquo;
          </mark>
        )}
      </blockquote>
      <figcaption className="flex items-center gap-1.5 text-xs font-medium" style={{ color: bad ? "var(--pen)" : color }}>
        <Icon className="size-3.5" aria-hidden />
        {name} {score}
      </figcaption>
    </figure>
  );
}

// Lines from his own profile that explain the grade: the strong ones for a high grade, the weak
// ones for a low grade, both in between. Strong = evidence from his best pillars; weak = evidence
// from his lowest pillars and the lines the rewrites flag. Layout pillars quote headings, so skip them.
type Mark = { pillar: string; score: number; text: string; bad: boolean };
function markedLines(grade: Grade, keys: readonly { key: string }[], max = 8): Mark[] {
  const seen = new Set<string>();
  const fresh = (text: string) => text.split(/\s+/).length >= 5 && !seen.has(text) && Boolean(seen.add(text));
  const pillars = keys
    .filter((p) => p.key !== "presentation" && p.key !== "story")
    .map((p) => ({ key: p.key, g: pillarOf(grade, p.key) }))
    .sort((a, b) => b.g.score - a.g.score);
  const good: Mark[] = pillars
    .filter((x) => x.g.score >= 80)
    .flatMap((x) => (x.g.evidence ?? []).map((text) => ({ pillar: x.key, score: x.g.score, text, bad: false })))
    .filter((m) => fresh(m.text));
  const low = [...pillars].reverse();
  const bad: Mark[] = [
    ...low.filter((x) => x.g.score < 85).flatMap((x) => (x.g.evidence ?? []).map((text) => ({ pillar: x.key, score: x.g.score, text, bad: true }))),
    ...grade.rewrites.map((r) => ({ pillar: low[0]?.key ?? "signal", score: low[0]?.g.score ?? 0, text: r.before.replace(/^\s*[•●▪◦■\-–*·➢►]\s*/, ""), bad: true })),
  ].filter((m) => fresh(m.text));
  const s = grade.overall.score;
  const list = s >= 85 ? [...good, ...bad.slice(0, 1)] : s < 70 ? [...bad, ...good.slice(0, 1)] : interleave(good, bad);
  return list.slice(0, max);
}
function interleave<T>(a: T[], b: T[]) {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean) as T[];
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
  const marks = markedLines(grade, PILLARS);
  const quip = quipFor(grade.overall.score, `${profileText ?? ""}|${target}`);
  const scoreCard = (
        <div className="mx-auto w-64 space-y-3 sm:w-72 lg:w-[180px] 2xl:w-full">
          <p className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: scoreColor(grade.overall.score) }}>
            {rankFor(grade.overall.score)}
          </p>
          <p className="text-balance text-center text-xl font-semibold leading-snug tracking-tight text-foreground/80 sm:text-2xl">
            {quip}
          </p>
          <SignalMeter score={grade.overall.score} className="mx-auto w-48 sm:w-56" />
          <GradeLine grade={grade.overall.grade} score={grade.overall.score} exact={grade.overall.exact} />
        </div>
  );

  return (
    <div className="2xl:grid 2xl:grid-cols-[19rem_minmax(0,1fr)_19rem] 2xl:items-start 2xl:gap-6">
      {/* Wide screens: the AI handoff and the score stay in view on both sides while he reads. */}
      <aside className="hidden 2xl:sticky 2xl:top-6 2xl:block 2xl:max-h-[calc(100vh-3rem)] 2xl:overflow-y-auto">
        <div className="panel rounded-3xl p-5 [&>section]:!block [&>section]:border-t-0 [&>section]:pt-0 [&>section>header]:mb-4 [&>section>header]:!flex-row">
          <AiHandoff grade={grade} target={target} profileText={profileText} />
        </div>
      </aside>
    <article className="relative space-y-10 overflow-hidden panel rounded-3xl p-5 sm:p-10">
      {/* The legal-pad margin rule: section names live left of it, the marking right of it. */}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-[calc(2.5rem+180px+1.75rem)] hidden w-px bg-margin lg:block" />
      {/* Verdict */}
      <header className={`grid items-center gap-6 ${SHEET_COLS}`}>
        <div className="justify-self-center lg:justify-self-auto 2xl:hidden">{scoreCard}</div>
        <div className="min-w-0 space-y-5 2xl:col-start-2">
          <p className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{grade.overall.verdict}</p>
          <dl className="grid gap-2.5">
            {PILLARS.map((p) => {
              const { color, icon: Icon } = inkOf(p.key);
              return (
              <div key={p.key} className="grid grid-cols-[120px_1fr_32px] items-center gap-3 text-sm">
                <dt className="flex items-center gap-2 font-medium">
                  <Icon className="size-4 shrink-0" style={{ color }} aria-hidden />
                  {p.name}
                </dt>
                <dd>
                  <ScoreBar score={pillarOf(grade, p.key).score} />
                </dd>
                <dd className="text-right">
                  <Score value={pillarOf(grade, p.key).score} />
                </dd>
              </div>
              );
            })}
            {grade.fit && (
              <div className="grid grid-cols-[120px_1fr_32px] items-center gap-3 text-sm">
                <dt className="flex items-center gap-2 font-medium">
                  <Crosshair className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  Fit
                </dt>
                <dd>
                  <ScoreBar score={grade.fit.score} />
                </dd>
                <dd className="text-right">
                  <Score value={grade.fit.score} />
                </dd>
              </div>
            )}
          </dl>
          {marks.length > 0 && (
            <div className="grid gap-x-6 gap-y-4 border-t border-border pt-5 sm:grid-cols-2">
              {marks.map((m) => (
                <MarkedLine key={m.text} {...m} />
              ))}
            </div>
          )}
        </div>
      </header>

      {previous && <Progress grade={grade} previous={previous} />}

      {/* The three biggest changes, ready to paste */}
      {grade.startHere?.length === 0 && grade.overall.score >= 90 && (
        <Section title="Start here">
          <NoChanges />
        </Section>
      )}
      {grade.startHere?.length > 0 && (
        <Section title="Start here">
          <ol className="space-y-6">
            {grade.startHere.map((s, i) => (
              <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 [overflow-wrap:anywhere]">
                <span className="font-hand text-2xl font-bold leading-none text-pen">{i + 1}</span>
                <div className="space-y-2">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">{s.change}</span>
                    <PillarTag name={s.lifts} mode={grade.mode ?? "resume"} />
                  </p>
                  <Change before={s.before} after={s.after} />
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <div className="2xl:hidden">
        <AiHandoff grade={grade} target={target} profileText={profileText} />
      </div>

      {li && <HeadlineSection g={li} dim={dim} />}
      {li && <AboutSection g={li} />}

      {/* Pillars */}
      <Section title="Why">
        <div className="divide-y divide-white/70">
          {PILLARS.map((p) => {
            const g = pillarOf(grade, p.key);
            const { color, icon: Icon } = inkOf(p.key);
            return (
              <div key={p.key} className="grid gap-2 py-5 first:pt-0 md:grid-cols-[140px_1fr] md:gap-6">
                <p className="flex items-center justify-between text-sm md:flex-col md:items-start md:justify-start md:gap-1">
                  <span className="flex items-center gap-2 font-semibold" style={{ color }}>
                    <Icon className="size-4" aria-hidden /> {p.name}
                  </span>
                  <Score value={g.score} />
                </p>
                <div className="space-y-2">
                  <p className="text-[15px] leading-relaxed">{g.why}</p>
                  {g.evidence.slice(0, 2).map((e, i) => (
                    <p key={i} className="text-sm leading-relaxed">
                      <span className="marked">&ldquo;{e}&rdquo;</span>
                    </p>
                  ))}
                  {g.fix && !/^\s*keep\b/i.test(g.fix) ? (
                    <p className="flex items-start gap-2 text-sm font-medium">
                      <ArrowRight className="mt-0.5 size-4 shrink-0 text-pass" aria-hidden />
                      {g.fix}
                    </p>
                  ) : g.score >= 90 ? (
                    <NoChanges />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Rule checks: counted, not guessed */}
      {grade.craft && (
        <Section title="Checks" note={`Craft ${grade.craft.score}/100`}>
          <ul className="divide-y divide-white/70">
            {grade.craft.checks.map((c) => (
              <li key={c.label} className="grid grid-cols-[12px_1fr] gap-x-3 py-3 text-sm sm:grid-cols-[12px_140px_1fr_1fr] sm:items-baseline">
                <span
                  className="mt-1.5 size-2 rounded-full sm:mt-0 sm:self-center"
                  style={{ background: c.info ? "var(--border)" : DOT[c.status] }}
                  aria-label={c.info ? "not scored" : c.status}
                />
                <span className="font-medium">{c.label}</span>
                <span className="col-start-2 tabular-nums text-muted-foreground sm:col-start-auto">{c.value}</span>
                <span className="col-start-2 sm:col-start-auto">
                  {c.tip}
                  {c.status !== "good" && (c.gain ?? 0) >= 0.5 && (
                    <span className="ml-2 whitespace-nowrap text-xs text-muted-foreground">up to +{Math.round(c.gain ?? 0) || 1}</span>
                  )}
                </span>
                {c.info ? null : c.sameAs && c.status !== "good" ? (
                  <p className="col-start-2 mt-1 text-sm text-muted-foreground sm:col-end-5">Fixed by the change under {c.sameAs}.</p>
                ) : c.fix && c.status !== "good" ? (
                  <div className="col-start-2 mt-2 sm:col-end-5">
                    <Change before={c.fix.before} after={c.fix.after} />
                  </div>
                ) : c.examples && c.examples.length > 0 && c.status !== "good" && (
                  <ul className="col-start-2 mt-2 space-y-1 sm:col-end-5">
                    {c.examples.map((e, i) => (
                      <li key={i}>
                        <span className="marked">{e}</span>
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
        {/* Target fit */}
        <Section title={target} note={`Fit ${grade.targetFit.score}/100`}>
          <ScoreBar score={grade.targetFit.score} />
          <p className="leading-relaxed">{grade.targetFit.summary}</p>
          <ul className="space-y-2">
            {grade.targetFit.gaps.map((g, i) => (
              <li key={i} className="rounded-2xl border border-white/70 bg-white/55 px-3 py-2 text-sm">
                {g}
              </li>
            ))}
          </ul>
        </Section>
        <KeywordsSection g={grade} />

        {/* Rewrites */}
        <Section title="Rewrites" note={grade.rewrites.length ? (li ? "Experience lines. Fill the brackets" : "Fill the brackets") : undefined}>
          {grade.rewrites.length === 0 && grade.overall.score >= 90 && <NoChanges />}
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
              <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 [overflow-wrap:anywhere]">
                <span className="font-hand text-2xl font-bold leading-none text-pen">{i + 1}</span>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{r.action}</span>
                  <span className="text-xs text-muted-foreground">{r.timeframe}</span>
                </p>
              </li>
            ))}
          </ol>
          {grade.stretch?.action && (
            <div className="rounded-2xl border border-pen/40 bg-white/55 px-4 py-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-pen"><Mountain className="size-4" aria-hidden /> Bigger goal</p>
              <p className="mt-1 font-medium">{grade.stretch.action}</p>
              {grade.stretch.how && <p className="mt-1 text-sm text-muted-foreground">{grade.stretch.how}</p>}
            </div>
          )}
        </Section>
      </div>

      {/* Cut + sections */}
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
                {/^(keep\b|no changes needed)/i.test(s.fix.trim()) ? <NoChanges /> : <p className="text-sm text-muted-foreground">{s.fix}</p>}
              </li>
            ))}
          </ul>
        </Section>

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
            <div className="space-y-1 border-t border-white/70 pt-3 text-xs leading-relaxed text-muted-foreground">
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
      <aside className="hidden 2xl:sticky 2xl:top-6 2xl:block">
        <div className="panel rounded-3xl p-5">{scoreCard}</div>
      </aside>
    </div>
  );
}
