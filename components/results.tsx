"use client";

import {
  ArrowRight, Check as CheckIcon, CircleCheck, Eye, Flag, GitCompareArrows, IdCard, LayoutList, Lightbulb, ListChecks, Mountain, PenLine, Rocket, Scissors, Search,
  Crosshair, Target, Trophy, type LucideIcon,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { aiHit } from "@/lib/ai-language";
import { CopyButton } from "./copy-button";
import { GlassButton } from "./liquid-glass";
import { PlainButton } from "./plain-button";
import { Highlight, Squiggle, Struck, TickedNumber } from "./ink";
import { SectionJump } from "./section-jump";
import { jumpTo } from "@/lib/jump";
import { aboutClear, headlineClear, skillsClear } from "@/lib/clear";
import { AiHandoff } from "./ai-handoff";
import { UNKNOWN_STAGE } from "@/lib/stage";
import type { Check, Grade, LinkedInGrade } from "@/lib/schema";
import type { HistoryEntry } from "@/lib/history";
import { loadDone, saveDone } from "@/lib/session";
import { allFixes } from "@/lib/ai-prompt";
import { oneFix, openCuts } from "@/lib/one-fix";
import type { Compared } from "@/lib/mismatch";
import { ABOUT_TRAITS, aboutScore, checksWeight, SKILLS_SHARE, PILLARS as BY_MODE, pillarOf } from "@/lib/pillars";
import type { KeywordHit, Place } from "@/lib/linkedin";
import { AFTER_COUNT, GradeLine, RisingBar, ScoreBar, SignalMeter, scoreColor } from "./score-gauge";
import { CountUp } from "./count-up";
import { HoverIcon } from "./hover-icon";
import { motion } from "motion/react";
import { inkOf } from "@/lib/ink";
import { quipFor, rankFor } from "@/lib/quips";
import { marksOf } from "@/lib/marks";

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
    : /out of school$|of work experience$/.test(st)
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
  About: [Eye, "bg-emerald-100 text-emerald-600"],
  "Search terms": [Search, "bg-blue-100 text-blue-600"],
  "Start here": [Flag, "bg-amber-100 text-amber-600"],
  Why: [Lightbulb, "bg-yellow-100 text-yellow-600"],
  Checks: [ListChecks, "bg-green-100 text-green-700"],
  "Resume vs LinkedIn": [GitCompareArrows, "bg-fuchsia-100 text-fuchsia-600"],
  Rewrites: [PenLine, "bg-violet-100 text-violet-600"],
  "Do next": [Rocket, "bg-indigo-100 text-indigo-600"],
  Cut: [Scissors, "bg-rose-100 text-rose-600"],
  "By section": [LayoutList, "bg-teal-100 text-teal-600"],
  Benchmark: [Trophy, "bg-orange-100 text-orange-600"],
};

export function SectionMark({ icon: Icon, tone }: { icon: LucideIcon; tone: string }) {
  return (
    <HoverIcon
      icon={Icon}
      className={`inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ${tone}`}
      iconClassName="size-4"
      strokeWidth={2.25}
    />
  );
}

// The sheet's left margin holds each section's name, the way a grader writes in the margin.
export const SHEET_COLS = "lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-x-14";

const slug = (s: string) => `s-${s.toLowerCase().replace(/[^a-z]+/g, "-")}`;

export function Section({ title, note, id, mark, children }: { title: string; note?: string; id?: string; mark?: [LucideIcon, string]; children: React.ReactNode }) {
  const [Icon, tone] = mark ?? SECTION_ICON[title] ?? [Target, "bg-red-100 text-red-600"];
  return (
    <section id={id ?? slug(title)} className={`grid scroll-mt-12 grid-cols-1 gap-4 border-t border-white/70 pt-8 ${SHEET_COLS}`}>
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
            {headlineClear(g) && <NoChanges />}
          </>
        ) : (
          <>
            {g.headline.current && <p className="text-sm text-muted-foreground"><Struck>{g.headline.current}</Struck></p>}
            <p className="text-sm text-pen">{g.headline.problem}</p>
            <ul className="space-y-3">
              {g.headline.options.map((o, i) => (
                <li key={i}>
                  <NewLine text={o.text}>
                    <p className={`text-xs tabular-nums ${o.text.length > 220 ? "text-pen" : "text-muted-foreground"}`}>{o.text.length}/220</p>
                  </NewLine>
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
  // Points the AI language took off the grade, one decimal.
  const aiOff = Math.round(aiHit(g.aiPercent ?? 0) * 10) / 10;
  return (
    <Section title="About" note={g.about ? `${aboutScore(g.about)}/100` : undefined}>
      {g.about && (
        <dl className="grid gap-2.5">
          {ABOUT_TRAITS.map((t) => {
            const x = g.about![t.key];
            return (
              <div key={t.key} className="grid grid-cols-[104px_1fr_32px] items-center gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted-foreground">{t.name}</dt>
                <dd>
                  <ScoreBar score={x.score} />
                </dd>
                <dd className="text-right font-semibold tabular-nums" style={{ color: scoreColor(x.score) }}>
                  {x.score}
                </dd>
                {x.fix && <dd className="col-span-3 text-muted-foreground">{x.fix}</dd>}
              </div>
            );
          })}
        </dl>
      )}
      {g.about && (
        <h3 className="flex items-baseline justify-between gap-3 text-sm font-semibold">
          AI language
          <span className={`tabular-nums ${aiOff ? "text-pen" : "text-pass"}`}>
            {g.aiPercent ?? 0}%{aiOff ? ` · −${aiOff}` : ""}
          </span>
        </h3>
      )}
      <h3 className="text-sm font-semibold">First 3 lines</h3>
      {a.current && !a.after ? (
        <>
          <p className="leading-relaxed">{a.current}</p>
          {aboutClear(g) ? <NoChanges /> : !a.keep && <p className="text-sm text-pen">{a.problem}</p>}
        </>
      ) : (
        <>
          {a.current ? (
            <p className="text-sm text-muted-foreground"><Struck>{a.current}</Struck></p>
          ) : (
            <p className="text-sm text-muted-foreground">No About yet.</p>
          )}
          <p className="text-sm text-pen">{a.problem}</p>
          {a.after && (
            <NewLine text={a.after} />
          )}
        </>
      )}
    </Section>
  );
}

function KeywordsSection({ g }: { g: { craft?: Grade["craft"]; keywordMap?: KeywordHit[]; mode: "resume" | "linkedin" } }) {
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
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={li ? "Search terms" : "Skills"}>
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
                        role="img"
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
        <NewLine text={missing.join(", ")} label="Add to Skills, if you use them: " />
      ) : (
        skillsClear(g) && <NoChanges />
      )}
    </Section>
  );
}

// New text with its Copy button: beside it on a laptop, under it on a phone so the text keeps its width.
function NewLine({ text, label, action, children }: { text: string; label?: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[16px_minmax(0,1fr)] items-start gap-x-3 gap-y-2 sm:grid-cols-[16px_minmax(0,1fr)_auto]">
      <ArrowRight className="mt-1 size-4 text-pass" aria-hidden />
      <div className="[overflow-wrap:anywhere]">
        <p className="font-medium leading-relaxed">
          {label}
          {text}
        </p>
        {children}
      </div>
      <div className="col-start-2 flex gap-2 sm:col-start-auto">
        {action}
        <CopyButton text={text} />
      </div>
    </div>
  );
}

// Which Start here fix already makes this change (same new text, or the same old line). 0 = none.
const same = (a?: string, b?: string) => {
  const n = (s?: string) => (s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return n(a) !== "" && n(a) === n(b);
};
const startFix = (grade: Grade, before?: string, after?: string) =>
  (grade.startHere ?? []).findIndex((s) => same(s.after, after) || same(s.before, before)) + 1;

// Advice that carries the new wording of a Start here fix inside it.
const inStart = (grade: Grade, fix?: string) => {
  const n = (t?: string) => (t ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return (grade.startHere ?? []).findIndex((s) => n(s.after).split(" ").length >= 4 && n(fix).includes(n(s.after))) + 1;
};

// A fix that is already under Start here: point to it instead of printing it twice.
function SeeFix({ n }: { n: number }) {
  return (
    <button
      type="button"
      onClick={() => jumpTo(`fix-${n}`, "center")}
      className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium hover:underline"
    >
      <ArrowRight className="size-4 text-pass" aria-hidden />
      Start here <span className="font-hand text-lg font-bold leading-none text-pen">{n}</span>
    </button>
  );
}

// Ticks survive switching tabs and a refresh. Keyed by the new text, so a fresh grade's fixes start open.
const doneFixes = new Set<string>();

// A before/after pair: old line struck through, new one ready to copy.
function Change({ before, after, action }: { before?: string; after: string; action?: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      {before && <p className="text-sm text-muted-foreground"><Struck>{before}</Struck></p>}
      <NewLine text={after} action={action} />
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
    parts.push({ name: "Checks", raw: ((grade.craft.score - previous.craft) * checksWeight(grade.mode ?? "resume")) / 100 });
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
          <Squiggle>&ldquo;{text}&rdquo;</Squiggle>
        ) : (
          <Highlight color={`color-mix(in oklch, ${color} 18%, transparent)`}>
            &ldquo;{text}&rdquo;
          </Highlight>
        )}
      </blockquote>
      <figcaption className="flex items-center gap-1.5 text-xs font-medium" style={{ color: bad ? "var(--pen)" : color }}>
        <Icon className="size-3.5" aria-hidden />
        {name} {score}
      </figcaption>
    </figure>
  );
}

// Failing checks first, then warnings, passes, and unscored ones last. Ties keep their order.
const URGENCY = { bad: 0, ok: 1, good: 2 } as const;
const byUrgency = (checks: Check[]) => [...checks].sort((a, b) => (a.info ? 3 : URGENCY[a.status]) - (b.info ? 3 : URGENCY[b.status]));

export function Results({
  grade: raw,
  target,
  retargeting,
  previous,
  profileText,
  compared,
  onAgain,
}: {
  grade: Grade;
  target: string;
  retargeting: boolean;
  previous?: HistoryEntry | null;
  profileText?: string;
  compared?: Compared | null;
  onAgain: () => void;
}) {
  const grade = useMemo(() => oneFix(raw), [raw]);
  const cuts = openCuts(grade);
  const hasRewrites = grade.rewrites.length > 0 || grade.overall.score >= 90;
  // Rewrites printed here in full; the rest point to Start here.
  const blanks = grade.rewrites.some((r) => /\[[^\]]+\]/.test(r.after) && !startFix(grade, r.before, r.after));
  const [done, setDone] = useState(() => {
    loadDone().forEach((d) => doneFixes.add(d));
    return new Set(doneFixes);
  });
  const toggleDone = (k: string) => {
    if (!doneFixes.delete(k)) doneFixes.add(k);
    saveDone(doneFixes);
    setDone(new Set(doneFixes));
  };
  const you = grade.overall.score;
  // The number rolls from the grade on screen before this one, else his last saved one.
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => setShown(you), [you]);
  const start = shown !== null && shown !== you ? shown : previous?.score;
  const from = start === you ? 0 : start;
  // The grade before a weak fit took its cut; null when fit cost nothing.
  const before = grade.overall.raw;
  const fitCut = grade.fit && before != null && before > you ? before : null;
  const PILLARS = BY_MODE[grade.mode ?? "resume"];
  const li = grade.mode === "linkedin" && "headline" in grade ? grade : null;
  const dim = retargeting ? "pointer-events-none opacity-40 transition-opacity" : "transition-opacity";
  const marks = marksOf(grade, PILLARS);
  const quip = quipFor(grade.overall.score, `${profileText ?? ""}|${target}`);
  // A blank profile (lib/blank.ts) has no lines to rewrite or cut.
  const blank = Boolean(li && !grade.craft && you === 0);
  const jumps = [
    ...(grade.startHere?.length || you >= 90 ? [{ id: slug("Start here"), label: "Start here" }] : []),
    ...(li ? [{ id: slug("Headline"), label: "Headline" }, { id: slug("About"), label: "About" }] : []),
    { id: "s-ai", label: "AI" },
    { id: slug("Why"), label: "Why" },
    ...(grade.craft ? [{ id: slug("Checks"), label: "Checks" }] : []),
    ...(compared ? [{ id: "s-mismatches", label: "Mismatches" }] : []),
    { id: "s-fit", label: "Fit" },
    ...(grade.keywordMap?.length ? (li ? [{ id: slug("Search terms"), label: "Search terms" }] : [{ id: slug("Skills"), label: "Skills" }]) : []),
    ...(blank ? ["By section"] : [...(hasRewrites ? ["Rewrites"] : []), "Do next", "Cut", "By section"]).map((t) => ({ id: slug(t), label: t })),
    ...(grade.benchmark ? [{ id: slug("Benchmark"), label: "Benchmark" }] : []),
  ];
  const scoreCard = (
        <div key={you} className="mx-auto w-64 space-y-3 sm:w-72 lg:w-[180px]">
          <motion.p
            className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: scoreColor(grade.overall.score) }}
            initial={{ opacity: 0, y: -28, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: AFTER_COUNT, type: "spring", stiffness: 520, damping: 13, opacity: { delay: AFTER_COUNT, duration: 0.15 } }}
          >
            {rankFor(grade.overall.score)}
          </motion.p>
          <motion.p
            className="text-balance text-center text-xl font-semibold leading-snug tracking-tight text-foreground/80 sm:text-2xl"
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: AFTER_COUNT + 0.2, type: "spring", stiffness: 420, damping: 15, opacity: { delay: AFTER_COUNT + 0.2, duration: 0.15 } }}
          >
            {quip}
          </motion.p>
          <SignalMeter score={you} from={from} className="mx-auto w-48 sm:w-56 lg:w-full" />
          <GradeLine grade={grade.overall.grade} score={you} from={from} className="mx-auto w-52 sm:w-60 lg:w-full" />
          {grade.backup && (
            <p className="mx-auto w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">Backup grader</p>
          )}
        </div>
  );

  return (
    <article className="relative space-y-10 overflow-clip panel rounded-3xl p-5 sm:p-10">
      {/* The legal-pad margin rule: section names live left of it, the marking right of it. */}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-[calc(2.5rem+180px+1.75rem)] hidden w-px bg-margin lg:block" />
      {/* Verdict */}
      <header className={`grid items-center gap-6 ${SHEET_COLS}`}>
        <div className="justify-self-center lg:justify-self-auto">{scoreCard}</div>
        <div className="min-w-0 space-y-5">
          <p className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{grade.overall.verdict}</p>
          <dl className="grid gap-2.5">
            {[
              ...PILLARS.map((p) => ({ key: p.key, name: p.name, score: pillarOf(grade, p.key).score, ...inkOf(p.key) })),
              ...(grade.fit ? [{ key: "fit", name: "Fit", score: grade.fit.score, color: "var(--muted-foreground)", icon: Crosshair }] : []),
            ].map((r, i) => {
              const at = AFTER_COUNT + 0.45 + i * 0.12;
              return (
                <motion.div
                  key={r.key}
                  className="grid grid-cols-[120px_1fr_32px] items-center gap-3 text-sm"
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: at, type: "spring", stiffness: 380, damping: 22, opacity: { delay: at, duration: 0.15 } }}
                >
                  <dt className="flex items-center gap-2 font-medium">
                    <HoverIcon icon={r.icon} className="inline-flex shrink-0" iconClassName="size-4" style={{ color: r.color }} />
                    {r.name}
                  </dt>
                  <dd>
                    <RisingBar score={r.score} delay={at + 0.05} />
                  </dd>
                  <dd className="text-right font-semibold" style={{ color: scoreColor(r.score) }}>
                    <CountUp to={r.score} delay={at + 0.05} duration={0.7} className="justify-end" />
                  </dd>
                  {r.key === "fit" && fitCut && (
                    <dd className="col-start-2 -mt-2 text-xs tabular-nums text-muted-foreground">
                      Grade {fitCut} → <span className="font-semibold text-pen">{you}</span>
                    </dd>
                  )}
                </motion.div>
              );
            })}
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

      <SectionJump items={jumps} />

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
              <li key={i} id={`fix-${i + 1}`} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 [overflow-wrap:anywhere]">
                <TickedNumber n={i + 1} done={done.has(s.after)} />
                <div className={`space-y-2 transition-opacity ${done.has(s.after) ? "opacity-50 focus-within:opacity-100 hover:opacity-100" : ""}`}>
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">{s.change}</span>
                    <PillarTag name={s.lifts} mode={grade.mode ?? "resume"} />
                  </p>
                  <Change
                    before={s.before}
                    after={s.after}
                    action={
                      <PlainButton
                        type="button"
                        size="sm"
                        material="tinted"
                        aria-pressed={done.has(s.after)}
                        onClick={() => toggleDone(s.after)}
                        className={done.has(s.after) ? "border-pass bg-pass/10 text-pass" : "bg-white/80 text-foreground"}
                      >
                        <span className="flex items-center gap-1.5">
                          <CheckIcon className="size-3.5" aria-hidden /> Done
                        </span>
                      </PlainButton>
                    }
                  />
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <GlassButton type="button" material="tinted" size="lg" className="bg-[#2e6be6] text-white" onClick={onAgain}>
              Grade again
            </GlassButton>
            <CopyButton text={allFixes(grade)} label="Copy all" size="lg" />
          </div>
        </Section>
      )}

      {li && <HeadlineSection g={li} dim={dim} />}
      {li && <AboutSection g={li} />}

      <div id="s-ai" className="scroll-mt-12">
        <AiHandoff grade={grade} target={target} profileText={profileText} />
      </div>

      {/* Pillars */}
      <Section title="Why">
        <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-2">
          {PILLARS.map((p) => {
            const g = pillarOf(grade, p.key);
            const { color, icon: Icon } = inkOf(p.key);
            return (
              <div key={p.key} className="grid content-start gap-2 md:grid-cols-[116px_minmax(0,1fr)] md:gap-5">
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
                  {inStart(grade, g.fix) ? (
                    <SeeFix n={inStart(grade, g.fix)} />
                  ) : g.fix && !/^\s*keep\b/i.test(g.fix) ? (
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
            {byUrgency(grade.craft.checks).map((c) => (
              <li key={c.label} className="grid grid-cols-[12px_1fr] gap-x-3 py-3 text-sm sm:grid-cols-[12px_140px_1fr_1fr] sm:items-baseline">
                <span
                  className="mt-1.5 size-2 rounded-full sm:mt-0 sm:self-center"
                  style={{ background: c.info ? "var(--border)" : DOT[c.status] }}
                  role="img"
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
                ) : c.fix && c.status !== "good" && startFix(grade, c.fix.before, c.fix.after) ? (
                  <div className="col-start-2 mt-1 sm:col-end-5">
                    <SeeFix n={startFix(grade, c.fix.before, c.fix.after)} />
                  </div>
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

      {compared && (
        <Section id="s-mismatches" title="Resume vs LinkedIn">
          {compared.rows.length === 0 ? (
            <NoChanges />
          ) : (
            <ul className="space-y-3">
              {compared.rows.map((m, i) => (
                <li key={i} className="grid gap-x-4 gap-y-1.5 rounded-2xl border border-white/70 bg-white/55 px-4 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]">
                  <p>
                    <span className="block font-semibold">{m.role}</span>
                    <span className="text-muted-foreground">{m.field}</span>
                  </p>
                  <p>
                    <span className="block text-xs text-muted-foreground">Resume</span>
                    {m.resume}
                  </p>
                  <p>
                    <span className="block text-xs text-muted-foreground">LinkedIn</span>
                    {m.linkedin}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <div className={`space-y-10 ${dim}`}>
        {/* Target fit */}
        <Section id="s-fit" title={target} note={`Fit ${grade.targetFit.score}/100`}>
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

        {!blank && (
        <>
        {/* Rewrites */}
        {hasRewrites && (
        <Section title="Rewrites" note={[li && grade.rewrites.length > 0 && "Experience lines", blanks && "Fill the brackets"].filter(Boolean).join(". ") || undefined}>
          {grade.rewrites.length === 0 && grade.overall.score >= 90 && <NoChanges />}
          <ul className="space-y-6">
            {grade.rewrites.map((r, i) => (
              <li key={i} className="space-y-2">
                <p className="text-sm text-muted-foreground"><Struck>{r.before}</Struck></p>
                {startFix(grade, r.before, r.after) ? (
                  <SeeFix n={startFix(grade, r.before, r.after)} />
                ) : (
                  <>
                    <p className="text-sm text-pen">{r.problem}</p>
                    <NewLine text={r.after} />
                  </>
                )}
              </li>
            ))}
          </ul>
        </Section>
        )}

        {/* Roadmap: a real sequence, so it's numbered */}
        <Section title="Do next">
          <ol className="space-y-3">
            {grade.roadmap.slice(0, 4).map((r, i) => (
              <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 [overflow-wrap:anywhere]">
                <span className="font-hand text-2xl font-bold leading-none text-pen">{i + 1}</span>
                <div className="space-y-1">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-medium">{r.action}</span>
                    <span className="text-xs text-muted-foreground">{r.timeframe}</span>
                  </p>
                  {r.how && <p className="text-sm text-muted-foreground">{r.how}</p>}
                </div>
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
        </>
        )}
      </div>

      {/* Cut + sections */}
        {!blank && (
        <Section title="Cut">
          {cuts.length === 0 && <NoChanges />}
          <ul className="space-y-2">
            {cuts.map((c, i) => (
              <li key={i} className="text-sm">
                <Struck strong>{c.text}</Struck>
                <span className="block text-muted-foreground">{c.reason}</span>
              </li>
            ))}
          </ul>
        </Section>
        )}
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
  );
}
