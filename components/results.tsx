"use client";

import {
  ArrowRight, Check, CircleCheck, Eye, Flag, IdCard, LayoutList, Lightbulb, ListChecks, Minus, Mountain, PenLine, Rocket, Scissors, Search,
  Crosshair, Target, Trophy, type LucideIcon,
} from "lucide-react";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";

import { CopyButton } from "./copy-button";
import { PlainButton } from "./plain-button";
import { AiHandoff } from "./ai-handoff";
import { UNKNOWN_STAGE } from "@/lib/stage";
import type { Grade, LinkedInGrade } from "@/lib/schema";
import type { HistoryEntry } from "@/lib/history";
import { checksWeight, SKILLS_SHARE, PILLARS as BY_MODE, pillarOf } from "@/lib/pillars";
import type { KeywordHit, Place } from "@/lib/linkedin";
import { AFTER_COUNT, GradeLine, RisingBar, ScoreBar, SignalMeter, scoreColor } from "./score-gauge";
import { CountUp } from "./count-up";
import { HoverIcon } from "./hover-icon";
import { motion } from "motion/react";
import { quipFor, rankFor } from "@/lib/quips";
import { inkOf } from "@/lib/ink";
import { marksOf } from "@/lib/marks";
import { GradeHistory } from "./grade-history";
import { ShareGrade } from "./share-grade";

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
    <HoverIcon
      icon={Icon}
      className={`inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ${tone}`}
      iconClassName="size-4"
      strokeWidth={2.25}
    />
  );
}

function Section({ title, note, action, children }: { title: string; note?: string; action?: React.ReactNode; children: React.ReactNode }) {
  const [Icon, tone] = SECTION_ICON[title] ?? [Target, "bg-red-100 text-red-600"];
  return (
    <section className="space-y-4 border-t border-white/70 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
          <SectionMark icon={Icon} tone={tone} />
          {title}
        </h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
        {action}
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
              <p className="flex-1 font-medium leading-relaxed">{withBlanks(a.after)}</p>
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
                      <span className="inline-flex size-4 items-center justify-center" aria-label={hit ? `In ${p.label}` : `Not in ${p.label}`}>
                        {hit ? <Check className="size-3.5 text-pass" strokeWidth={3} aria-hidden /> : <Minus className="size-3.5 text-muted-foreground" strokeWidth={3} aria-hidden />}
                      </span>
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

// [bracketed] blanks in a rewrite, underlined in pen so they aren't only a color.
function withBlanks(text: string) {
  return text.split(/(\[[^\]]*\])/g).map((part, i) =>
    part.startsWith("[") && part.endsWith("]") ? (
      <span key={i} className="underline decoration-pen decoration-[1.5px] underline-offset-[3px]">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

// Focus mode is opt-in. The full list stays the default; this browser remembers the choice.
const FOCUS_KEY = "st-start-focus";
const focusEvent = "st-start-focus";

function focusOn() {
  try {
    return localStorage.getItem(FOCUS_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeFocus(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === FOCUS_KEY || e.key === null) cb();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(focusEvent, cb);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(focusEvent, cb);
  };
}

function setFocusOn(on: boolean) {
  try {
    localStorage.setItem(FOCUS_KEY, on ? "1" : "0");
  } catch {}
  window.dispatchEvent(new Event(focusEvent));
}

type StartItem = Grade["startHere"][number];

function StartHere({ items }: { items: StartItem[] }) {
  const on = useSyncExternalStore(subscribeFocus, focusOn, () => false);
  const [i, setI] = useState(0);
  const [live, setLive] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const regionId = useId();
  const n = items.length;
  const at = Math.min(i, n - 1);
  const item = items[at];

  useEffect(() => {
    const el = root.current;
    const active = document.activeElement;
    if (el && active instanceof HTMLButtonElement && active.disabled && el.contains(active)) el.focus();
  }, [at]);

  function go(next: number) {
    const to = Math.max(0, Math.min(n - 1, next));
    if (to === at) return;
    setI(to);
    setLive(`${to + 1} of ${n}. ${items[to].change}`);
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const k = e.key;
    if (k !== "ArrowRight" && k !== "ArrowLeft" && k !== "ArrowDown" && k !== "ArrowUp" && k !== "Home" && k !== "End") return;
    e.preventDefault();
    go(k === "Home" ? 0 : k === "End" ? n - 1 : k === "ArrowRight" || k === "ArrowDown" ? at + 1 : at - 1);
  }

  return (
    <Section
      title="Start here"
      action={
        <PlainButton
          size="sm"
          aria-pressed={on}
          aria-controls={regionId}
          onClick={() => setFocusOn(!on)}
          className={`min-h-11 ${on ? "border-transparent bg-foreground text-background" : "bg-white/80 text-foreground"}`}
        >
          Focus
        </PlainButton>
      }
    >
      {on ? (
        <div
          id={regionId}
          ref={root}
          tabIndex={0}
          role="group"
          aria-label={`${at + 1} of ${n}, ${item.change}`}
          onKeyDown={onKey}
          className="space-y-4 rounded-2xl border border-black/10 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.05)] [overflow-wrap:anywhere]"
        >
          <p className="font-hand text-4xl font-bold leading-none text-pen">
            {at + 1} of {n}
          </p>
          <h3 className="text-base font-semibold">{item.change}</h3>
          <Change before={item.before} after={item.after} />
          <div className="flex gap-2">
            <PlainButton size="sm" className="min-h-11 flex-1 bg-white/80" disabled={at === 0} onClick={() => go(at - 1)}>
              Back
            </PlainButton>
            <PlainButton size="sm" className="min-h-11 flex-1 bg-white/80" disabled={at === n - 1} onClick={() => go(at + 1)}>
              Next
            </PlainButton>
          </div>
          <p className="sr-only" aria-live="polite">
            {live}
          </p>
        </div>
      ) : (
        <ol id={regionId} className="space-y-6">
          {items.map((s, index) => (
            <li key={index} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 [overflow-wrap:anywhere]">
              <span className="font-hand text-2xl font-bold leading-none text-pen">{index + 1}</span>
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
        <p className="flex-1 font-medium leading-relaxed">{withBlanks(after)}</p>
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
    <div className="space-y-2 rounded-2xl border border-white/70 bg-white/55 px-4 py-3 text-sm">
      <p>
        <span className="text-muted-foreground">Last time ({when}):</span> <span className="tabular-nums">{previous.score}</span> → <Score value={now} />{" "}
        <span className={`font-semibold tabular-nums ${d > 0 ? "text-pass" : d < 0 ? "text-pen" : "text-muted-foreground"}`}>
          {d > 0 ? `+${d}` : d === 0 ? "no change" : d}
        </span>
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

export function Results({
  grade,
  target,
  retargeting,
  previous,
  profileText,
  profile,
}: {
  grade: Grade;
  target: string;
  retargeting: boolean;
  previous?: HistoryEntry | null;
  profileText?: string;
  profile?: string;
}) {
  const you = grade.overall.score;
  const PILLARS = BY_MODE[grade.mode ?? "resume"];
  const li = grade.mode === "linkedin" && "headline" in grade ? grade : null;
  const dim = retargeting ? "pointer-events-none opacity-40 transition-opacity" : "transition-opacity";
  const marks = marksOf(grade, PILLARS);
  const quip = quipFor(grade.overall.score, `${profileText ?? ""}|${target}`);
  const scoreCard = (
        <div className="mx-auto w-72 max-w-full space-y-3">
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
          <SignalMeter score={grade.overall.score} className="mx-auto w-48 sm:w-56" />
          <div>
            <GradeLine grade={grade.overall.grade} score={grade.overall.score} />
            <GradeHistory key={`${grade.mode ?? "resume"}|${target}|${profile ?? ""}`} mode={grade.mode ?? "resume"} target={target} profile={profile ?? ""} />
            <ShareGrade
              letter={grade.overall.grade}
              score={grade.overall.score}
              target={target}
              pillars={PILLARS.map((p) => ({ key: p.key, name: p.name, score: pillarOf(grade, p.key).score }))}
            />
          </div>
        </div>
  );

  return (
    <article className="panel space-y-10 rounded-3xl p-5 sm:p-10" aria-busy={retargeting}>
      {/* Verdict */}
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <div className="shrink-0 self-center sm:self-auto">{scoreCard}</div>
        <div className="min-w-0 flex-1 space-y-5">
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
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <HoverIcon icon={r.icon} className="inline-flex shrink-0" iconClassName="size-4" style={{ color: r.color }} />
                    {r.name}
                  </dt>
                  <dd>
                    <RisingBar score={r.score} delay={at + 0.05} />
                  </dd>
                  <dd className="text-right font-semibold" style={{ color: scoreColor(r.score) }}>
                    <CountUp to={r.score} delay={at + 0.05} duration={0.7} className="justify-end" />
                  </dd>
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

      {/* The three biggest changes, ready to paste */}
      {grade.startHere?.length === 0 && grade.overall.score >= 90 && (
        <Section title="Start here">
          <NoChanges />
        </Section>
      )}
      {grade.startHere?.length > 0 && <StartHere key={grade.startHere.map((s) => `${s.change}\n${s.before}\n${s.after}`).join("\n\n")} items={grade.startHere} />}

      <AiHandoff grade={grade} target={target} profileText={profileText} />

      {li && (
        <div className="grid gap-10 lg:grid-cols-2">
          <HeadlineSection g={li} dim={dim} />
          <AboutSection g={li} />
        </div>
      )}

      {/* Pillars */}
      <Section title="Why">
        <div className="divide-y divide-white/70">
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
        <div className={li || grade.keywordMap?.length ? "grid gap-10 lg:grid-cols-2" : ""}>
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
        </div>

        <div className="grid gap-10 lg:grid-cols-2">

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
                  <p className="flex-1 font-medium leading-relaxed">{withBlanks(r.after)}</p>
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
