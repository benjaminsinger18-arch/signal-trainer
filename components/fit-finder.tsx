"use client";

// "Find your fit": separate from the ranker. Its answers stay in this browser tab and go only
// to /api/fit; nothing here touches a grade. Icons carry most of the meaning; the answer
// values sent to the API are the full labels in lib/fit.ts.
import { useEffect, useState } from "react";
import {
  ArrowLeft, BarChart3, BookOpen, Cake, Cog, Compass, Crown, Flame, FlaskConical, Globe, GraduationCap, Hammer,
  HandHeart, Heart, Laptop, LifeBuoy, MapPin, Megaphone, MessageSquare, Microscope, Network, Palette, Rocket, Rows3, Scale,
  Info, Shield, SlidersHorizontal, Target, TrendingUp, Trophy, Truck, User, Users, X, Zap, type LucideIcon,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";
import { PlainButton } from "@/components/plain-button";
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
const PLACE_ICON: Record<string, [LucideIcon, string]> = { Anywhere: [Globe, C.blue], Remote: [Laptop, C.violet] };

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

function Field({ icon: Icon, color, label, children }: { icon: LucideIcon; color: string; label: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="inline-flex items-center gap-1.5 pb-1 text-sm font-medium">
        <Icon className="size-4" style={{ color }} aria-hidden />
        {label}
      </legend>
      {children}
    </fieldset>
  );
}

function Title({ icon: Icon, color, children }: { icon: LucideIcon; color: string; children: React.ReactNode }) {
  return (
    <h2 className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="inline-flex size-8 items-center justify-center rounded-lg" style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>
        <Icon className="size-4" aria-hidden />
      </span>
      {children}
    </h2>
  );
}

const input = "min-h-9 w-full rounded-2xl border border-white/70 bg-white/55 px-2.5 text-sm outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10";

function industryLabel(id: string) {
  return INDUSTRIES.find((i) => i.id === id)?.label ?? id;
}

function PickCard({ p, top, onPick }: { p: FitPick; top?: boolean; onPick: (p: FitPick) => void }) {
  return (
    <div className={`panel space-y-3 p-5 ${top ? "rounded-3xl border-foreground" : "rounded-2xl"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          {top && <Trophy className="mb-1 size-5 text-amber-500" aria-label="Best fit" />}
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
      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
        <Scale className="mt-0.5 size-4 shrink-0" aria-label="Tradeoff" />
        {p.tradeoff}
      </p>
      <PlainButton
        type="button"
        size={top ? "md" : "sm"}
        aria-label={`Grade for this: ${p.job}, ${industryLabel(p.industryId)}, ${p.city}`}
        onClick={() => onPick(p)}
        className={top ? "bg-[#2e6be6] text-white" : "bg-white/80 text-foreground"}
      >
        Grade for this
      </PlainButton>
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
      <button type="button" onClick={onBack} className="-ml-2 inline-flex min-h-9 cursor-pointer px-2 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Back
      </button>
      <h1 className="flex items-center gap-3 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
        <Compass className="size-9 sm:size-11" aria-hidden /> Find your fit.
      </h1>

      <section className="panel grid gap-8 rounded-3xl p-5 sm:p-7 lg:grid-cols-2 lg:gap-10">
        <div className="space-y-6">
          <Title icon={User} color={C.blue}>About you</Title>
          <Field icon={Cake} color={C.pink} label="Age">
            {pills(a.age, AGES, (v) => set({ age: v }))}
          </Field>
          <Field icon={GraduationCap} color={C.blue} label="School">
            {pills(a.education, EDUCATION, (v) => set({ education: v }))}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field icon={BookOpen} color={C.violet} label="Major">
              <input aria-label="Major or background" value={a.field ?? ""} maxLength={120} onChange={(e) => set({ field: e.target.value })} placeholder="Economics" className={input} />
            </Field>
            <Field icon={MapPin} color={C.red} label="Home">
              <input aria-label="Where you live now" value={a.city ?? ""} maxLength={80} onChange={(e) => set({ city: e.target.value })} placeholder="Columbus, OH" className={input} />
            </Field>
          </div>
          <Field icon={Truck} color={C.teal} label="Move?">
            {pills(a.move, MOVE, (v) => set({ move: v }))}
          </Field>

          <div className="pt-2">
            <Title icon={Target} color={C.amber}>Goals</Title>
          </div>
          <Field icon={Globe} color={C.blue} label="Live">
            <div className="flex flex-wrap gap-2">
              {["Anywhere", ...LOCATIONS].map((l) => (
                <Pill key={l} label={l} icon={PLACE_ICON[l]?.[0]} color={PLACE_ICON[l]?.[1]} active={!!a.places?.includes(l)} onClick={() => set({ places: toggle(a.places, l) })} />
              ))}
              <input aria-label="Other places" value={a.placesOther ?? ""} maxLength={80} onChange={(e) => set({ placesOther: e.target.value })} placeholder="Other" className="min-h-8 w-36 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10" />
            </div>
          </Field>
          <Field icon={Heart} color={C.pink} label="Work you enjoy">
            <div className="flex flex-wrap gap-2">
              {WORK.map((w) => {
                const [Icon, label, color] = WORK_UI[w];
                return <Pill key={w} label={label} icon={Icon} color={color} active={!!a.work?.includes(w)} onClick={() => set({ work: toggle(a.work, w) })} />;
              })}
              <input aria-label="Other work" value={a.workOther ?? ""} maxLength={80} onChange={(e) => set({ workOther: e.target.value })} placeholder="Other" className="min-h-8 w-36 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10" />
            </div>
          </Field>
        </div>

        <div className="space-y-6">
          <Title icon={SlidersHorizontal} color={C.violet}>How you like to work</Title>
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
            <Title icon={Flame} color={C.pink}>What drives you</Title>
          </div>
          <Field icon={Heart} color={C.red} label="Passions">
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
          <Field icon={MessageSquare} color={C.teal} label="Else">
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

          <div className="flex flex-wrap items-center gap-3">
            <GlassButton
              type="button"
              material="tinted"
              size="lg"
              className="bg-[#2e6be6] text-white"
              onClick={submit}
              disabled={count < 3 || loading}
            >
              {loading ? "Thinking..." : "Find my fit"}
            </GlassButton>
            <div className="flex items-center gap-1.5" role="status" aria-label={`${count} answered`}>
              {[0, 1, 2].map((i) => (
                <span key={i} className={`size-2.5 rounded-full transition-colors ${i < count ? "bg-foreground" : "bg-border"}`} />
              ))}
              {count > 3 && <span className="pl-1 text-sm tabular-nums text-muted-foreground">{count}</span>}
            </div>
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
          <PickCard p={result.top} top onPick={onPick} />
          {result.alternates.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {result.alternates.map((p, i) => (
                <PickCard key={i} p={p} onPick={onPick} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
