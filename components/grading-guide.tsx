"use client";

import { AI_FREE_UNDER, AI_HIT_MAX } from "@/lib/ai-language";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Info, X } from "lucide-react";
import {
  CHECKS,
  CHECK_DOWN,
  CHECK_NEUTRAL,
  CHECK_STEP,
  CHECK_UP,
  DISPUTABLE,
  EMPTY_ROLES_CAP,
  ABOUT_SHARE,
  ABOUT_TRAITS,
  FIT_FLOOR,
  FIT_FULL, FIT_SAME_FUNCTION, TRACK_ABLE, TRACK_CUT, TRACK_KNOWN, TRACK_YEARS,
  FIT_STEP,
  PILLARS,
  SIGNALS,
  SKILLS_SHARE,
  TENURE_CAP,
  STAGE_MAX_CUT,
  UNPLACED_CAPS,
  NO_CHANGE_PROOF_CAP,
  NEW_FUNCTION_BASE,
  NEW_FUNCTION_PER_YEAR,
  UNPLACED_PULL,
  NO_CHANGE_PULL,
  EARLY_PROOF_NONE,
  STALE_PROOF_NONE,
  NEW_FUNCTION_YEARS,
  STALE_PROOF,
  STALE_YEARS,
  EARLY_MAX_OUT,
  EARLY_PROOF,
  EARLY_BASE,
  EARLY_PER_YEAR,
  STAGE_PEAK_YEARS,
  TENURE_PILLARS,
  TENURE_YEARS,
  TENURE_ELITE,
  checkShare,
  checksWeight,
  fitFactor,
  type CheckDef,
  type Mode, MEASURED_SHARE, MEASURED_FULL_AT, MEASURED_NONE_AT, NO_BULLETS_CHECK_CAP, KEEP_FROM, KEEP_FLOOR } from "@/lib/pillars";

// Every number below comes from lib/pillars.ts, so the guide
// stays true when the scoring changes. Only the prose is written here.

// Judged by the AI from the profile images (lib/checks.ts linkedinReport).
const IMAGE_CHECKS = ["Photo", "Banner"];
const SIGNAL_LABELS: string[] = SIGNALS.map((s) => s.label);

const fmt = (n: number, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      {children}
    </section>
  );
}

function source(c: CheckDef) {
  if (IMAGE_CHECKS.includes(c.label)) return "AI, from images";
  if (c.label === "About") return "AI, from your About alone";
  if (SIGNAL_LABELS.includes(c.label)) return "Code, read off the page";
  if ((DISPUTABLE as readonly string[]).includes(c.label)) return "Code, AI may overrule";
  return "Code";
}

export function GradingGuide({ mode }: { mode: Mode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  // While open: body scroll stays put, and Escape closes only this window. The capture
  // listener on window runs before the host panel's document listener and stops it there,
  // wherever focus is (a click on plain text can move focus out of the dialog).
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      e.preventDefault();
      ref.current?.close();
    };
    window.addEventListener("keydown", esc, true);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", esc, true);
    };
  }, [open]);

  const show = () => {
    ref.current?.showModal();
    setOpen(true);
  };
  const close = () => ref.current?.close();

  const li = mode === "linkedin";
  const pillars = PILLARS[mode];
  const pillarSum = pillars.reduce((s, p) => s + p.weight, 0);
  const weight = checksWeight(mode);
  const checks = CHECKS[mode];
  const scored = checks.filter((c) => !c.penalty);
  const checkTotal = scored.reduce((s, c) => s + c.points, 0);
  const tenure = pillars.filter((p) => (TENURE_PILLARS as readonly string[]).includes(p.key)).map((p) => p.name);
  const emptyPillar = pillars.find((p) => p.key === (li ? "proof" : "signal"))?.name;
  const disputable = checks.filter((c) => (DISPUTABLE as readonly string[]).includes(c.label)).map((c) => c.label);
  const lastPillar = pillars[pillars.length - 1].name;

  // LinkedIn check move: where it hits its caps.
  const fullUp = CHECK_NEUTRAL + CHECK_UP / CHECK_STEP;
  const fullDown = CHECK_NEUTRAL - CHECK_DOWN / CHECK_STEP;
  // Fit: the score where the floor starts.
  const floorAt = Math.round(FIT_FULL - ((1 - FIT_FLOOR) * 100) / FIT_STEP);
  const fitExamples = [100, FIT_FULL, FIT_FULL - 10, FIT_FULL - 30, floorAt, 0].filter((v, i, a) => v >= 0 && a.indexOf(v) === i);

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/70 bg-white/70 px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/40"
      >
        <Info className="size-4" aria-hidden />
        More info
      </button>

      {/* Native dialog: top layer (not clipped by the panel), focus moves in, Escape closes.
          It stays inside this component's DOM, so the host panel's outside-click check sees
          clicks here as inside. */}
      <dialog
        ref={ref}
        aria-labelledby="grading-guide-title"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-3xl border border-white/75 bg-white p-0 text-foreground shadow-[0_12px_40px_rgba(16,24,40,0.18)] backdrop:bg-black/30 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-black/5 px-5 py-4 sm:px-6">
            <h2 id="grading-guide-title" className="font-semibold tracking-tight">
              How {li ? "a LinkedIn" : "a resume"} grade is computed
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="space-y-7 overflow-y-auto px-5 pb-6 pt-5 text-sm leading-relaxed sm:px-6">
            <Section title="1. The score">
              {li ? (
                <>
                  <p>
                    The AI scores five pillars from 0 to 100. Their weights add up to {pillarSum}, so the pillar grade is the weighted average,
                    rescaled to 100.
                  </p>
                  <p>
                    The rule checks then move that grade: (check score − {CHECK_NEUTRAL}) × {fmt(CHECK_STEP, 3)} grade points. The move stays
                    between −{CHECK_DOWN} and +{CHECK_UP}.
                  </p>
                  <p>
                    The longer you have worked, the more you need to show: years since school (or of work) take off up to{" "}
                    {fmt(STAGE_MAX_CUT * 100, 0)}%, growing evenly until {STAGE_PEAK_YEARS} years. Students lose nothing.
                  </p>
                  <p>
                    Out of school, the AI also answers yes/no questions. No known employer and no public proof of your own (a major award,{" "}
                    {"10,000+"} users, a {"100,000+"} audience): Credibility moves {UNPLACED_PULL * 100}% of the way down to {UNPLACED_CAPS.credibility},
                    Findability and Proof to {UNPLACED_CAPS.proof}, and the checks can’t lift the grade. No change you caused in the last 3
                    years: Proof moves {NO_CHANGE_PULL * 100}% of the way down to {NO_CHANGE_PROOF_CAP}.
                  </p>
                  <p>
                    {NEW_FUNCTION_YEARS}+ years out: the grade tops out at {NEW_FUNCTION_BASE} + {NEW_FUNCTION_PER_YEAR} per year in the function.
                    Up to {EARLY_MAX_OUT} years out: {EARLY_BASE} + {EARLY_PER_YEAR} per year, in full with Proof of {EARLY_PROOF} or less, fading out
                    by {EARLY_PROOF_NONE}. After {STALE_YEARS} years, the years cut counts twice with Proof of {STALE_PROOF} or less, fading out by{" "}
                    {STALE_PROOF_NONE}.
                  </p>
                  <p>These apply, then the result is multiplied by the fit factor and rounded.</p>
                  <pre className="whitespace-pre-wrap break-words rounded-xl bg-secondary px-3 py-2 text-xs leading-relaxed">
                    {`pillars = Σ(pillar × weight) / ${pillarSum}
move    = (checks − ${CHECK_NEUTRAL}) × ${fmt(CHECK_STEP, 3)}, from −${CHECK_DOWN} to +${CHECK_UP}
stage   = 1 − ${fmt(STAGE_MAX_CUT, 2)} × min(years, ${STAGE_PEAK_YEARS}) / ${STAGE_PEAK_YEARS}
grade   = min(cap, (pillars + move) × stage) × fit factor`}
                  </pre>
                </>
              ) : (
                <>
                  <p>
                    The AI scores five pillars from 0 to 100. Each counts for its weight ({pillarSum}% together). The rule checks give a check
                    score from 0 to 100 that counts for the other {weight}%.
                  </p>
                  <p>These apply, then the result is multiplied by the fit factor and rounded.</p>
                  <pre className="whitespace-pre-wrap break-words rounded-xl bg-secondary px-3 py-2 text-xs leading-relaxed">
                    {`raw   = Σ(pillar × weight%) + checks × ${weight}%
grade = min(cap, raw) × fit factor`}
                  </pre>
                </>
              )}
              <p className="font-medium">Order of steps</p>
              <ol className="list-decimal space-y-1 pl-5">
                <li>The AI scores each pillar.</li>
                {li ? (
                  <li>
                    Findability is {fmt((1 - SKILLS_SHARE) * 100, 0)}% the AI&apos;s score and {fmt(SKILLS_SHARE * 100, 0)}% search-term coverage:
                    the share of the target&apos;s search terms found on the profile.
                  </li>
                ) : (
                  <li>
                    Each pillar is blended with a rule-counted score, up to {fmt(MEASURED_SHARE * 100, 0)}% of it. Signal, Agency, Ownership
                    and Intelligence are counted from work bullets, GPA, honors and skills; Presentation uses the check score. The rule share
                    is full at {MEASURED_FULL_AT} or more work bullets, smaller below that, and zero at {MEASURED_NONE_AT} or fewer.
                  </li>
                )}
                <li>Pillar caps apply (section 4).</li>
                <li>Pillars and checks combine into one score, capped at 100.</li>
                <li>The fit factor scales it (section 5).</li>
              </ol>
            </Section>

            <Section title="2. Pillars">
              <ul className="space-y-2.5">
                {pillars.map((p) => (
                  <li key={p.key} className="rounded-xl bg-secondary/60 px-3 py-2">
                    <div className="flex items-baseline justify-between gap-3 font-medium">
                      <span>{p.name}</span>
                      <span className="shrink-0">
                        {li ? `${fmt((p.weight * 100) / pillarSum)}%` : `${p.weight}%`}
                      </span>
                    </div>
                    <p className="text-muted-foreground">{p.def}</p>
                  </li>
                ))}
              </ul>
              {li && (
                <p>
                  About is rated as writing, not as a resume: {ABOUT_TRAITS.map((t) => t.name.toLowerCase()).join(", ")}, averaged. Each starts high and drops only for real faults: contradictions, AI-written paragraphs, too casual, off topic, far too long or dense. Buzzwords are fine. That is{" "}
                  {Math.round(ABOUT_SHARE * 100)}% of Story. Wins and numbers are never required there. AI language takes up to {AI_HIT_MAX} points off the grade before fit: {AI_HIT_MAX} × the share of your About that reads as AI. Under {AI_FREE_UNDER}% costs nothing. It is an estimate from the wording, not proof.
                </p>
              )}
              {li ? (
                <p className="text-muted-foreground">Share of the pillar grade (weight ÷ {pillarSum}).</p>
              ) : (
                <p className="text-muted-foreground">Share of the whole grade. Checks are the other {weight}%.</p>
              )}
            </Section>

            <Section title="3. Checks">
              {li ? (
                <p>
                  Check score = points earned ÷ points possible × 100. A check counts only when the page shows what it needs (a headline, About,
                  experience lines, a URL, images, a section); the rest leave the total. Many give partial credit. The column on the right is a
                  check&apos;s full swing in grade points: its points ÷ {checkTotal} × {fmt(weight)}. The swings add up to {fmt(weight)}, but the
                  total move is capped at −{CHECK_DOWN} / +{CHECK_UP}.
                </p>
              ) : (
                <p>
                  Check score = points earned ÷ points possible × 100. The column on the right is a check&apos;s slice of the whole grade: its
                  points ÷ {checkTotal} × {weight}%. Space use counts only for a PDF; without one it leaves the total. Many checks give partial
                  credit.
                </p>
              )}
              <ul className="divide-y divide-black/5">
                {checks.map((c) => {
                  const share = checkShare(mode, c);
                  return (
                    <li key={c.label} className="py-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className={`font-medium ${c.penalty ? "text-pen" : ""}`}>{c.label}</span>
                        <span className={`shrink-0 ${c.penalty ? "text-pen" : ""}`}>
                          {c.penalty ? "−" : ""}
                          {c.points} pts · {c.penalty ? "−" : li ? "±" : ""}
                          {fmt(share)}
                          {li ? "" : "%"}
                        </span>
                      </div>
                      <p className="text-muted-foreground">{c.what}</p>
                      <p className="text-xs text-muted-foreground">{source(c)}</p>
                    </li>
                  );
                })}
              </ul>
              <p>
                {checks
                  .filter((c) => c.penalty)
                  .map((c) => c.label)
                  .join(", ")}{" "}
                {checks.filter((c) => c.penalty).length > 1 ? "are penalties" : "is a penalty"}: when found, its points are
                subtracted from the points earned. It never adds.
              </p>
              {li && (
                <p>
                  {SIGNAL_LABELS.join(", ")} are read off the copied page. Not found means not counted either way. Photo and Banner are rated by
                  the AI from images, and left out when there are none.
                </p>
              )}
              <p>
                Judgment checks ({disputable.join(", ")}): if one is flagged, the AI may overrule it by quoting your own text. That check then
                counts as passed.
              </p>
            </Section>

            <Section title="4. Caps and limits">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Short track record: under {TENURE_YEARS} years in the target&apos;s function, {tenure.join(" and ")} top out at {TENURE_CAP},
                  and so does the grade before fit, unless the pillars already average {TENURE_ELITE} or more (elite). The AI counts only roles doing
                  this job; internships and student roles count for their actual months.
                </li>
                <li>
                  Empty roles: if the current role has no description, or more than half the roles have none, {emptyPillar} tops out at{" "}
                  {EMPTY_ROLES_CAP}.
                </li>
                {li && <li>Blank profile: no headline, About, jobs or projects scores 0.</li>}
                <li>A pillar the AI marks as needing no change, scored {KEEP_FROM} or more, is raised to {KEEP_FLOOR}.</li>
                {li ? (
                  <>
                    <li>
                      Check move: a check score of {fmt(fullUp, 0)} or more gives the full +{CHECK_UP}; {fmt(fullDown, 0)} or less gives the
                      full −{CHECK_DOWN}; {CHECK_NEUTRAL} moves nothing.
                    </li>
                    <li>
                      Lift taper: above a pillar grade of 90, the lift shrinks by a tenth per point, to zero at 100. A drag is never softened.
                    </li>
                  </>
                ) : (
                  <>
                    <li>No work bullets found: the check score tops out at {NO_BULLETS_CHECK_CAP}.</li>
                    <li>
                      No readable text (a scanned PDF): the checks&apos; {weight}% goes to {lastPillar} instead.
                    </li>
                  </>
                )}
                <li>The grade stays between 0 and 100.</li>
              </ul>
            </Section>

            <Section title="5. Fit">
              <p>
                A separate AI pass scores fit to the target from 0 to 100, seeing only the target and the profile. Fit {FIT_FULL} or more keeps
                the full grade. Each point below {FIT_FULL} takes off {fmt(FIT_STEP, 4)}%. The factor never goes under {fmt(FIT_FLOOR, 2)}, reached at
                fit {fmt(floorAt, 0)}. The same function in another industry never goes under fit {FIT_SAME_FUNCTION}, for a picked job or Undecided.
              </p>
              <p>
                Resume, under {TRACK_YEARS} years in the target&apos;s function: up to {TRACK_CUT * 100}% off, shrinking to 0 at {TRACK_YEARS} years.
                Intelligence {TRACK_ABLE} or more: nothing off. A widely known employer in that function: up to {fmt(TRACK_CUT * TRACK_KNOWN * 100, 0)}%.
              </p>
              <pre className="whitespace-pre-wrap break-words rounded-xl bg-secondary px-3 py-2 text-xs leading-relaxed">
                {`factor = max(${FIT_FLOOR}, min(1, 1 − (${FIT_FULL} − fit) × ${FIT_STEP}%))`}
              </pre>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
                {fitExamples.map((f) => (
                  <li key={f} className="flex justify-between rounded-md bg-secondary/60 px-2.5 py-1">
                    <span>Fit {f}</span>
                    <span>× {fmt(fitFactor(f), 3)}</span>
                  </li>
                ))}
              </ul>
              <p>
                Location never changes the grade. A target city only sets the benchmark: a top applicant for this job in that city.
              </p>
            </Section>
          </div>
        </div>
      </dialog>
    </>
  );
}
