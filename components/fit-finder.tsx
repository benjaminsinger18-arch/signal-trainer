"use client";

// "Find your fit": separate from the ranker. Its answers stay in this browser tab and go only
// to /api/fit; nothing here touches a grade. Icons carry most of the meaning; the answer
// values sent to the API are the full labels in lib/fit.ts.
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, BarChart3, CircleCheck, Cog, Crown, Flame, FlaskConical, Hammer, HandHeart, Heart, Info, LifeBuoy, Megaphone,
  Microscope, Network, Palette, Rocket, Rows3, Scale, Shield, SlidersHorizontal, Square, Target, TrendingUp, User, Users, X, Zap,
  type LucideIcon,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";
import { PlainButton } from "@/components/plain-button";
import { CountUp } from "@/components/count-up";
import { StepProgress } from "@/components/grading-progress";
import { SectionMark } from "@/components/results";
import { COUNT_DELAY, COUNT_DURATION, RisingBar, SignalMeter, scoreColor } from "@/components/score-gauge";
import { jumpTo } from "@/lib/jump";
import { AGES, EDUCATION, MOVE, SLIDERS, WORK, answered, type FitAnswers, type FitPick, type FitResult, type SliderKey } from "@/lib/fit";
import { INDUSTRIES, LOCATIONS } from "@/lib/targets";

const KEY = "signal-trainer-fit";

// Same inks as the rest of the app (LinkedIn steps, pillar colors).
const C = { blue: "#2e6be6", violet: "#7a4fe0", teal: "#00927e", amber: "#c77a0a", pink: "#d6407f", green: "#067647", red: "#d92d20" };

// Short label + icon for each answer; the value sent stays the full label.
const WORK_UI: Record<(typeof WORK)[number], [LucideIcon, string, string]> = {
  "Building things": [Hammer, "Build", C.amber],
  "Analyzing numbers": [BarChart3, "Numbers", C.blue],
  "Persuading and selling": [Megaphone, "Sell", C.red],
  "Creating and design": [Palette, "Design", C.pink],
  Research: [FlaskConical, "Research", C.violet],
  "Organizing and operations": [Cog, "Operations", C.teal],
  "Helping people": [HandHeart, "Help people", C.green],
  "Leading teams": [Crown, "Lead", C.amber],
};
const SLIDER_UI: Record<SliderKey, [[LucideIcon, string, string], [LucideIcon, string, string]]> = {
  pace: [[Zap, "Fast", C.amber], [Microscope, "Careful", C.blue]],
  guidance: [[LifeBuoy, "Guided", C.teal], [Rocket, "Autonomous", C.violet]],
  structure: [[Rows3, "Flat", C.green], [Network, "Hierarchy", C.blue]],
  team: [[Users, "Team", C.pink], [User, "Solo", C.violet]],
  risk: [[Shield, "Stable", C.teal], [TrendingUp, "Upside", C.green]],
  hours: [[Scale, "Balanced", C.blue], [Flame, "All-in", C.red]],
};

function Pill({ label, icon: Icon, color, active, onClick }: { label: string; icon?: LucideIcon; color?: string; active: boolean; onClick: () => void }) {
  return (
    <PlainButton
      type="button"
      size="sm"
      material="tinted"
      aria-pressed={active}
      onClick={onClick}
      iconPosition="start"
      icon={Icon ? <Icon className="size-3.5" style={active ? undefined : { color }} aria-hidden /> : undefined}
      className={active ? "bg-[#2e6be6] text-white" : "bg-white/80 text-foreground"}
    >
      {label}
    </PlainButton>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="pb-2 text-sm font-medium">{label}</legend>
      {children}
    </fieldset>
  );
}

function Title({ icon, tone, children }: { icon: LucideIcon; tone: string; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
      <SectionMark icon={icon} tone={tone} />
      {children}
    </h2>
  );
}

const input = "min-h-9 w-full rounded-2xl border border-white/70 bg-white/55 px-2.5 text-sm outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10";

function industryLabel(id: string) {
  return INDUSTRIES.find((i) => i.id === id)?.label ?? id;
}

const place = (p: FitPick) => `${industryLabel(p.industryId)} · ${p.city}`;
const gradeLabel = (p: FitPick) => `Grade for this: ${p.job}, ${industryLabel(p.industryId)}, ${p.city}`;

function Tradeoff({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-2 text-sm text-muted-foreground">
      <Scale className="mt-0.5 size-4 shrink-0" aria-label="Tradeoff" />
      {text}
    </p>
  );
}

// The best pick, laid out like the top of a grade: the signal on the left, the reasons on the right.
function TopPick({ p, onPick }: { p: FitPick; onPick: (p: FitPick) => void }) {
  return (
    <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
      <div className="w-64 shrink-0 space-y-3 self-center sm:w-72">
        <SignalMeter score={p.fit} className="mx-auto w-48 sm:w-56" />
        <p className="flex items-center justify-center text-5xl font-bold tracking-tight" style={{ color: scoreColor(p.fit) }} aria-label={`${p.fit}% fit`}>
          <CountUp to={p.fit} delay={COUNT_DELAY} duration={COUNT_DURATION} />%
        </p>
      </div>
      <div className="min-w-0 flex-1 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">{p.job}</h2>
          <p className="text-muted-foreground">{place(p)}</p>
        </div>
        <ul className="space-y-2">
          {p.why.map((w, i) => (
            <li key={i} className="flex items-start gap-2 text-[15px] leading-relaxed">
              <CircleCheck className="mt-1 size-4 shrink-0 text-pass" aria-hidden />
              {w}
            </li>
          ))}
        </ul>
        <Tradeoff text={p.tradeoff} />
        <GlassButton type="button" material="tinted" size="lg" className="bg-[#2e6be6] text-white" aria-label={gradeLabel(p)} onClick={() => onPick(p)}>
          Grade for this
        </GlassButton>
      </div>
    </header>
  );
}

function NextPick({ p, n, onPick }: { p: FitPick; n: number; onPick: (p: FitPick) => void }) {
  return (
    <div className="grid min-w-0 grid-cols-[28px_minmax(0,1fr)] gap-3 border-t border-white/70 pt-8">
      <span className="font-hand text-3xl font-bold leading-none text-pen">{n}</span>
      <div className="space-y-3">
        <div>
          <p className="flex items-baseline justify-between gap-4 text-xl font-semibold tracking-tight">
            {p.job}
            <span className="tabular-nums" style={{ color: scoreColor(p.fit) }}>{p.fit}%</span>
          </p>
          <p className="text-sm text-muted-foreground">{place(p)}</p>
        </div>
        <RisingBar score={p.fit} delay={COUNT_DELAY + n * 0.12} />
        <p className="text-[15px] leading-relaxed">{p.why[0]}</p>
        <Tradeoff text={p.tradeoff} />
        <PlainButton type="button" size="sm" aria-label={gradeLabel(p)} onClick={() => onPick(p)} className="bg-white/80 text-foreground">
          Grade for this
        </PlainButton>
      </div>
    </div>
  );
}

export function FitFinder({ onBack, onPick }: { onBack: () => void; onPick: (p: FitPick) => void }) {
  const [a, setA] = useState<FitAnswers>({});
  const [result, setResult] = useState<FitResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Answers survive going back to grading, for this tab only.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      // Drop answers saved under old options (salary, "35+", "Master's or PhD").
      if (saved) {
        const { salary: _salary, ...rest } = JSON.parse(saved) as FitAnswers;
        void _salary;
        if (rest.age && !AGES.includes(rest.age)) delete rest.age;
        if (rest.education && !EDUCATION.includes(rest.education)) delete rest.education;
        // Sliders were 1-5 before; now 0-100.
        if (rest.style && sessionStorage.getItem(`${KEY}-scale`) !== "100") {
          rest.style = Object.fromEntries(Object.entries(rest.style).map(([k, v]) => [k, Math.round(((v ?? 3) - 1) * 25)]));
          sessionStorage.setItem(KEY, JSON.stringify(rest));
        }
        sessionStorage.setItem(`${KEY}-scale`, "100");
        setA(rest);
      }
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
  // One pick from a list; clicking the picked one again unpicks it.
  const pills = <T extends string>(value: T | undefined, options: readonly T[], onChange: (v: T | undefined) => void) => (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Pill key={o} label={o} active={value === o} onClick={() => onChange(value === o ? undefined : o)} />
      ))}
    </div>
  );

  const count = answered(a);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  async function submit() {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/fit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(a), signal: ctrl.signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
      setResult(data);
      try {
        sessionStorage.setItem(`${KEY}-result`, JSON.stringify(data));
      } catch {}
      setTimeout(() => jumpTo("fit-result"), 50);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      if (abort.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 pb-24 pt-8 sm:pt-10 lg:gap-5 lg:pt-7">
      <header className="grid gap-5 lg:grid-cols-[1fr_minmax(0,480px)] lg:items-start">
        <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
          Find your fit.
          <br />
          Then grade for it.
        </h1>
        <GlassButton
          type="button"
          size="lg"
          onClick={onBack}
          iconPosition="start"
          icon={<ArrowLeft className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
          className="w-full justify-start text-sm"
        >
          <span className="font-semibold">Back</span>
        </GlassButton>
      </header>

      <section className="panel grid gap-8 rounded-3xl p-5 sm:p-7 lg:grid-cols-2 lg:gap-x-10 lg:gap-y-6">
        <div className="space-y-6">
          <Title icon={User} tone="bg-sky-100 text-sky-600">About you</Title>
          <Field label="Age">
            {pills(a.age, AGES, (v) => set({ age: v }))}
          </Field>
          <Field label="School">
            {pills(a.education, EDUCATION, (v) => set({ education: v }))}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Major">
              <input aria-label="Major or background" value={a.field ?? ""} maxLength={120} onChange={(e) => set({ field: e.target.value })} placeholder="Economics" className={input} />
            </Field>
            <Field label="Home">
              <input aria-label="Where you live now" value={a.city ?? ""} maxLength={80} onChange={(e) => set({ city: e.target.value })} placeholder="Columbus, OH" className={input} />
            </Field>
          </div>
          <Field label="Move?">
            {pills(a.move, MOVE, (v) => set({ move: v }))}
          </Field>

          <div className="pt-2">
            <Title icon={Target} tone="bg-red-100 text-red-600">Goals</Title>
          </div>
          <Field label="Live">
            <div className="flex flex-wrap gap-2">
              {["Anywhere", ...LOCATIONS].map((l) => (
                <Pill key={l} label={l} active={!!a.places?.includes(l)} onClick={() => set({ places: toggle(a.places, l) })} />
              ))}
              <input aria-label="Other places" value={a.placesOther ?? ""} maxLength={80} onChange={(e) => set({ placesOther: e.target.value })} placeholder="Other" className="min-h-8 w-36 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10" />
            </div>
          </Field>
          <Field label="Work you enjoy">
            <div className="flex flex-wrap gap-2">
              {WORK.map((w) => {
                const [Icon, label, color] = WORK_UI[w];
                return <Pill key={w} label={label} icon={Icon} color={color} active={!!a.work?.includes(w)} onClick={() => set({ work: toggle(a.work, w) })} />;
              })}
              <input aria-label="Other work" value={a.workOther ?? ""} maxLength={80} onChange={(e) => set({ workOther: e.target.value })} placeholder="Other" className="min-h-8 w-36 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10" />
            </div>
          </Field>
        </div>

        <div className="space-y-6 lg:border-l lg:border-white/70 lg:pl-10">
          <Title icon={SlidersHorizontal} tone="bg-violet-100 text-violet-600">How you like to work</Title>
          <div className="space-y-5">
            {SLIDERS.map((s) => {
              const v = a.style?.[s.key];
              const [[LIcon, lLabel, lColor], [RIcon, rLabel, rColor]] = SLIDER_UI[s.key];
              return (
                <div key={s.key} className="space-y-2">
                  <div className="relative flex items-center justify-between gap-3 text-sm">
                    <span className={`inline-flex items-center gap-1.5 ${v !== undefined && v < 45 ? "font-medium" : "text-muted-foreground"}`}>
                      <LIcon className="size-4" style={{ color: lColor }} aria-hidden /> {lLabel}
                    </span>
                    <span className="group absolute left-[calc(50%-16px)] top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2">
                      <button type="button" aria-label={`What ${lLabel} and ${rLabel} mean`} aria-expanded={tip === s.key} onClick={() => setTip(tip === s.key ? null : s.key)} onBlur={() => setTip(null)} className="inline-flex size-6 cursor-help items-center justify-center rounded-full text-muted-foreground/70 hover:text-[#2e6be6] focus-visible:text-[#2e6be6] focus-visible:outline-none">
                        <Info className="size-3.5" aria-hidden />
                      </button>
                      <span role="tooltip" className={`pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 w-64 max-w-[80vw] -translate-x-1/2 ${tip === s.key ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"} rounded-md bg-foreground px-2.5 py-1.5 text-left text-xs leading-snug text-background shadow-md transition duration-150 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100`}>
                        <span className="block"><b className="font-semibold">{lLabel}:</b> {s.help[0]}</span>
                        <span className="mt-1 block"><b className="font-semibold">{rLabel}:</b> {s.help[1]}</span>
                      </span>
                    </span>
                    <span className={`inline-flex items-center gap-1.5 ${v !== undefined && v > 55 ? "font-medium" : "text-muted-foreground"}`}>
                      {rLabel} <RIcon className="size-4" style={{ color: rColor }} aria-hidden />
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={v ?? 50}
                      aria-label={`${s.left} or ${s.right}`}
                      data-unset={v === undefined || undefined}
                      onChange={(e) => set({ style: { ...a.style, [s.key]: Number(e.target.value) } })}
                      className="fit-range w-full"
                      style={{ "--p": `${v ?? 50}%` } as React.CSSProperties}
                    />
                    <button
                      type="button"
                      aria-label="Clear"
                      onClick={() => {
                        const rest = { ...a.style };
                        delete rest[s.key];
                        set({ style: rest });
                      }}
                      className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground ${v !== undefined ? "" : "invisible"}`}
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <Title icon={Heart} tone="bg-rose-100 text-rose-600">What drives you</Title>
          </div>
          <Field label="Passions">
            <textarea
              aria-label="What are you passionate about?"
              value={a.passions ?? ""}
              maxLength={600}
              rows={3}
              onChange={(e) => set({ passions: e.target.value })}
              placeholder="Sports, climate, startups..."
              className={`${input} resize-none py-2`}
            />
          </Field>
          <Field label="Else">
            <textarea
              aria-label="Anything else?"
              value={a.other ?? ""}
              maxLength={600}
              rows={2}
              onChange={(e) => set({ other: e.target.value })}
              placeholder="Near family, warm weather..."
              className={`${input} resize-none py-2`}
            />
          </Field>
        </div>

        {/* Always in reach, like Grade it. */}
        <div className="sticky bottom-0 z-10 -mx-2 space-y-3 rounded-2xl bg-white/95 px-2 py-3 backdrop-blur-md lg:col-span-2">
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <GlassButton type="button" material="tinted" size="lg" className="bg-[#2e6be6] text-white" onClick={submit} disabled={count < 3 || loading}>
              {loading ? "Matching…" : "Find my fit"}
            </GlassButton>
            {loading && (
              <PlainButton
                type="button"
                size="lg"
                onClick={() => {
                  abort.current?.abort();
                  setLoading(false);
                }}
                className="bg-white/80 text-foreground"
                iconPosition="start"
                icon={<Square className="size-3.5 fill-current" aria-hidden />}
              >
                Stop
              </PlainButton>
            )}
            {count < 3 && (
              <p role="status" className="self-start rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground sm:self-auto">
                {3 - count} more
              </p>
            )}
          </div>
          {error && (
            <p role="alert" className="rounded-2xl border border-pen/30 bg-pen/5 px-4 py-3 text-sm text-pen">
              {error}
            </p>
          )}
          {loading && (
            <div className="rounded-2xl border border-white/70 bg-white/55 p-4">
              <StepProgress label="Matching" steps={["Reading your answers", "Matching jobs", "Picking cities"]} expected={5} done={false} />
            </div>
          )}
        </div>
      </section>

      {result && (
        <article id="fit-result" key={JSON.stringify(result)} className="panel mt-4 scroll-mt-8 space-y-10 rounded-3xl p-5 sm:p-10">
          <TopPick p={result.top} onPick={onPick} />
          {result.alternates.length > 0 && (
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
              {result.alternates.map((p, i) => (
                <NextPick key={i} p={p} n={i + 2} onPick={onPick} />
              ))}
            </div>
          )}
        </article>
      )}
    </div>
  );
}
