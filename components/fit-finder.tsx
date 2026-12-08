"use client";

// "Find your fit": separate from the ranker. Its answers stay in this browser tab and go only
// to /api/fit; nothing here touches a grade. Icons carry most of the meaning; the answer
// values sent to the API are the full labels in lib/fit.ts.
import { useEffect, useState } from "react";
import {
  ArrowLeft, BarChart3, BookOpen, Cake, Cog, Compass, Crown, DollarSign, Flame, FlaskConical, Globe, GraduationCap, Hammer,
  HandHeart, Heart, Laptop, LifeBuoy, MapPin, Megaphone, MessageSquare, Microscope, Network, Palette, Rocket, Rows3, Scale,
  Shield, SlidersHorizontal, Target, TrendingUp, Trophy, Truck, User, Users, X, Zap, type LucideIcon,
} from "lucide-react";
import { ShimmerButton } from "@/components/shimmer-button";
import { AGES, EDUCATION, MOVE, SALARY, SLIDERS, WORK, answered, type FitAnswers, type FitPick, type FitResult, type SliderKey } from "@/lib/fit";
import { INDUSTRIES, LOCATIONS } from "@/lib/targets";

const KEY = "signal-trainer-fit";

// Short label + icon for each answer; the value sent stays the full label.
const WORK_UI: Record<(typeof WORK)[number], [LucideIcon, string]> = {
  "Building things": [Hammer, "Build"],
  "Analyzing numbers": [BarChart3, "Numbers"],
  "Persuading and selling": [Megaphone, "Sell"],
  "Creating and design": [Palette, "Design"],
  Research: [FlaskConical, "Research"],
  "Organizing and operations": [Cog, "Operations"],
  "Helping people": [HandHeart, "Help people"],
  "Leading teams": [Crown, "Lead"],
};
const SLIDER_UI: Record<SliderKey, [[LucideIcon, string], [LucideIcon, string]]> = {
  pace: [[Zap, "Fast"], [Microscope, "Careful"]],
  guidance: [[LifeBuoy, "Guided"], [Rocket, "Autonomous"]],
  structure: [[Rows3, "Flat"], [Network, "Hierarchy"]],
  team: [[Users, "Team"], [User, "Solo"]],
  risk: [[Shield, "Stable"], [TrendingUp, "Upside"]],
  hours: [[Scale, "Balanced"], [Flame, "All-in"]],
};
const PLACE_ICON: Record<string, LucideIcon> = { Anywhere: Globe, Remote: Laptop };

function Pill({ label, icon: Icon, active, onClick }: { label: string; icon?: LucideIcon; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors ${
        active ? "border-foreground bg-foreground text-background" : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
      }`}
    >
      {Icon && <Icon className="size-3.5" aria-hidden />}
      {label}
    </button>
  );
}

function Field({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="inline-flex items-center gap-1.5 pb-1 text-sm font-medium">
        <Icon className="size-4 text-muted-foreground" aria-hidden />
        {label}
      </legend>
      {children}
    </fieldset>
  );
}

function Title({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-foreground text-background">
        <Icon className="size-4" aria-hidden />
      </span>
      {children}
    </h2>
  );
}

const input = "min-h-9 w-full rounded-md border border-border bg-transparent px-2.5 text-sm outline-none focus:border-foreground";

function industryLabel(id: string) {
  return INDUSTRIES.find((i) => i.id === id)?.label ?? id;
}

function PickCard({ p, top }: { p: FitPick; top?: boolean }) {
  return (
    <div className={`space-y-3 rounded-xl border bg-card p-5 ${top ? "border-foreground" : "border-border"}`}>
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
  // One pick from a list; clicking the picked one again unpicks it.
  const pills = <T extends string>(value: T | undefined, options: readonly T[], onChange: (v: T | undefined) => void) => (
    <div className="flex flex-wrap gap-1.5">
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
      <button type="button" onClick={onBack} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Back
      </button>
      <h1 className="flex items-center gap-3 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
        <Compass className="size-9 sm:size-11" aria-hidden /> Find your fit.
      </h1>

      <section className="grid gap-8 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-7 lg:grid-cols-2 lg:gap-10">
        <div className="space-y-6">
          <Title icon={User}>About you</Title>
          <Field icon={Cake} label="Age">
            {pills(a.age, AGES, (v) => set({ age: v }))}
          </Field>
          <Field icon={GraduationCap} label="School">
            {pills(a.education, EDUCATION, (v) => set({ education: v }))}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field icon={BookOpen} label="Major">
              <input aria-label="Major or background" value={a.field ?? ""} maxLength={120} onChange={(e) => set({ field: e.target.value })} placeholder="Economics" className={input} />
            </Field>
            <Field icon={MapPin} label="Home">
              <input aria-label="Where you live now" value={a.city ?? ""} maxLength={80} onChange={(e) => set({ city: e.target.value })} placeholder="Columbus, OH" className={input} />
            </Field>
          </div>
          <Field icon={Truck} label="Move?">
            {pills(a.move, MOVE, (v) => set({ move: v }))}
          </Field>

          <div className="pt-2">
            <Title icon={Target}>Goals</Title>
          </div>
          <Field icon={DollarSign} label="Salary in 5 yrs">
            {pills(a.salary, SALARY, (v) => set({ salary: v }))}
          </Field>
          <Field icon={Globe} label="Live where">
            <div className="flex flex-wrap gap-1.5">
              {["Anywhere", ...LOCATIONS].map((l) => (
                <Pill key={l} label={l} icon={PLACE_ICON[l]} active={!!a.places?.includes(l)} onClick={() => set({ places: toggle(a.places, l) })} />
              ))}
            </div>
          </Field>
          <Field icon={Heart} label="Work you enjoy">
            <div className="flex flex-wrap gap-1.5">
              {WORK.map((w) => {
                const [Icon, label] = WORK_UI[w];
                return <Pill key={w} label={label} icon={Icon} active={!!a.work?.includes(w)} onClick={() => set({ work: toggle(a.work, w) })} />;
              })}
            </div>
          </Field>
        </div>

        <div className="space-y-6">
          <Title icon={SlidersHorizontal}>How you work</Title>
          <div className="space-y-5">
            {SLIDERS.map((s) => {
              const v = a.style?.[s.key];
              const [[LIcon, lLabel], [RIcon, rLabel]] = SLIDER_UI[s.key];
              return (
                <div key={s.key} className="space-y-1.5">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className={`inline-flex items-center gap-1.5 ${v && v < 3 ? "font-medium" : "text-muted-foreground"}`}>
                      <LIcon className="size-4" aria-hidden /> {lLabel}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 ${v && v > 3 ? "font-medium" : "text-muted-foreground"}`}>
                      {rLabel} <RIcon className="size-4" aria-hidden />
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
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
                    <button
                      type="button"
                      aria-label="Clear"
                      onClick={() => {
                        const rest = { ...a.style };
                        delete rest[s.key];
                        set({ style: rest });
                      }}
                      className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground ${v ? "" : "invisible"}`}
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <Title icon={Flame}>What drives you</Title>
          </div>
          <Field icon={Heart} label="Passions">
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
          <Field icon={MessageSquare} label="Else">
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
            <ShimmerButton type="button" onClick={submit} disabled={count < 3 || loading} className="disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? "Thinking..." : "Find my fit"}
            </ShimmerButton>
            <div className="flex items-center gap-1.5" aria-live="polite" aria-label={`${count} answered`}>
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
          <PickCard p={result.top} top />
          {result.alternates.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {result.alternates.map((p, i) => (
                <PickCard key={i} p={p} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
