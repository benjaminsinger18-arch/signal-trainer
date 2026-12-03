"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { FileUp, X, RotateCw } from "lucide-react";
import { ContinuousTabs } from "@/components/continuous-tabs";
import { ShimmerButton } from "@/components/shimmer-button";
import { LabeledProgressIndicator } from "@/components/labeled-progress-indicator";
import { Results } from "@/components/results";
import { HowGraded } from "@/components/how-graded";
import type { Grade, Mode, TargetGrade } from "@/lib/schema";
import { EXTRAS, PILLARS, type ExtraKey, type Extras } from "@/lib/pillars";

const BROAD = ["Finance", "Consulting", "Startups", "Sales", "Tech", "Marketing", "Real estate", "Operations"];
const SPECIFIC = [
  "Founding ops at a seed-stage AI startup",
  "Middle-market investment banking analyst",
  "Enterprise sales at a B2B SaaS company",
  "Product manager at a consumer app",
];

const LOADING: Record<Mode, string[]> = {
  resume: ["Reading", "Counting numbers", "Finding “responsible for”", "Checking Ben"],
  linkedin: ["Reading", "Searching like a recruiter", "Reading above the fold", "Checking Ben"],
};

const TITLE: Record<Mode, string> = { resume: "Grade your resume.", linkedin: "Grade your LinkedIn." };
const SUB: Record<Mode, string> = {
  resume: "Scored like a recruiter would, for the job you want.",
  linkedin: "Scored the way recruiters find you: search, headline, the top of About.",
};

const COPY: Record<Mode, { label: string; placeholder: string; hint: string }> = {
  resume: {
    label: "Resume",
    placeholder: "Paste it.",
    hint: "Or drop a PDF or .docx",
  },
  linkedin: {
    label: "LinkedIn",
    placeholder: "Paste your profile.",
    hint: "Or Resources → Save to PDF, drop it here",
  },
};

type FileState = { name: string; pdfBase64?: string; text?: string } | null;

async function readFile(file: File): Promise<FileState> {
  const name = file.name;
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) {
    if (file.size > 3 * 1024 * 1024) throw new Error("That PDF is over 3 MB. Export a smaller one or paste the text.");
    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { name, pdfBase64: btoa(bin) };
  }
  if (lower.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return { name, text: value };
  }
  if (lower.endsWith(".txt") || lower.endsWith(".md")) return { name, text: await file.text() };
  throw new Error("Use a PDF, a .docx, or paste the text.");
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("resume");
  const [text, setText] = useState("");
  const [file, setFile] = useState<FileState>(null);
  const [target, setTarget] = useState("");
  const [gradedTarget, setGradedTarget] = useState("");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [loading, setLoading] = useState<"full" | "target" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [extras, setExtras] = useState<Extras>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const profileText = file?.text ?? text;
  const hasProfile = Boolean(file?.pdfBase64 || profileText.trim().length > 40);
  const canGrade = hasProfile && target.trim().length > 1 && !loading;

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    try {
      setFile(await readFile(f));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function call(focus: "full" | "target") {
    setLoading(focus);
    setError(null);
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          focus,
          target: target.trim(),
          text: file?.pdfBase64 ? undefined : profileText,
          pdfBase64: file?.pdfBase64,
          extras: mode === "linkedin" ? extras : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Broke. Try again.");
      if (focus === "full") {
        setGrade(data as Grade);
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      } else {
        setGrade((g) => (g ? { ...g, ...(data as TargetGrade) } : g));
      }
      setGradedTarget(target.trim());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  function switchMode(id: string) {
    setMode(id as Mode);
    setGrade(null);
    setFile(null);
    setText("");
    setError(null);
  }

  const targetChanged = grade && target.trim() && target.trim() !== gradedTarget;

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6 sm:pt-20">
        <header className="space-y-5">
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            {TITLE[mode]}
            <br />
            Then fix it.
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">{SUB[mode]}</p>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 pt-2 text-sm sm:grid-cols-5 sm:gap-x-6">
            {PILLARS[mode].map((p) => (
              <div key={p.key}>
                <dt className="font-semibold">{p.name}</dt>
                <dd className="text-muted-foreground">{p.short}</dd>
              </div>
            ))}
          </dl>
          <a href="#how" className="inline-block text-sm font-medium underline decoration-border underline-offset-4 hover:decoration-foreground">
            How it&apos;s graded
          </a>
        </header>

        <section className="mt-12 space-y-6 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-8">
          <div className="flex">
            <ContinuousTabs
              tabs={[
                { id: "resume", label: "Resume" },
                { id: "linkedin", label: "LinkedIn" },
              ]}
              defaultActiveId="resume"
              onChange={switchMode}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="profile" className="text-sm font-medium">
              {COPY[mode].label}
            </label>
            {file ? (
              <div className="flex min-h-12 items-center justify-between rounded-lg border border-pass/40 bg-pass/5 px-4 text-sm">
                <span className="truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="ml-3 inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  aria-label="Remove file"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  onFile(e.dataTransfer.files[0]);
                }}
                className={`rounded-lg border transition-colors focus-within:border-foreground ${dragging ? "border-foreground bg-secondary" : "border-input"}`}
              >
                <textarea
                  id="profile"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={COPY[mode].placeholder}
                  rows={9}
                  className="w-full resize-y rounded-t-lg bg-transparent p-4 text-base outline-none placeholder:text-muted-foreground/70 focus-visible:outline-none"
                />
                <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2 text-sm text-muted-foreground">
                  <span>{COPY[mode].hint}</span>
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 text-foreground transition-colors hover:border-input hover:bg-secondary"
                  >
                    <FileUp className="size-4" aria-hidden /> Upload
                  </button>
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    className="hidden"
                    onChange={(e) => onFile(e.target.files?.[0] ?? undefined)}
                  />
                </div>
              </div>
            )}
          </div>

          {mode === "linkedin" && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">On your profile</legend>
              <p className="text-sm text-muted-foreground">The text can&apos;t show these. Skip any you&apos;re not sure about.</p>
              <div className="grid gap-x-6 gap-y-1 pt-1 sm:grid-cols-2">
                {EXTRAS.map((e) => (
                  <div key={e.key} className="flex min-h-11 items-center justify-between gap-3 text-sm">
                    <span>{e.label}</span>
                    <div className="flex shrink-0 gap-1" role="group" aria-label={e.label}>
                      {([true, false] as const).map((v) => {
                        const on = extras[e.key as ExtraKey] === v;
                        return (
                          <button
                            key={String(v)}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              setExtras((x) => {
                                const next = { ...x };
                                if (on) delete next[e.key as ExtraKey];
                                else next[e.key as ExtraKey] = v;
                                return next;
                              })
                            }
                            className={`min-h-9 min-w-12 cursor-pointer rounded-md border px-3 transition-colors ${
                              on
                                ? "border-foreground bg-foreground text-background"
                                : "border-border text-muted-foreground hover:border-input hover:text-foreground"
                            }`}
                          >
                            {v ? "Yes" : "No"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          <div className="space-y-2">
            <label htmlFor="target" className="text-sm font-medium">
              Target job
            </label>
            <input
              id="target"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Role, stage, industry"
              maxLength={200}
              className="min-h-12 w-full rounded-lg border border-input bg-transparent px-4 text-base outline-none focus:border-foreground"
            />
            {[
              ["Broad", BROAD],
              ["Specific", SPECIFIC],
            ].map(([label, chips]) => (
              <div key={label as string} className="grid gap-2 sm:grid-cols-[64px_1fr] sm:items-start">
                <span className="text-xs text-muted-foreground sm:pt-2.5">{label}</span>
                <div className="flex flex-wrap gap-2">
                {(chips as string[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTarget(c)}
                    className={`min-h-9 cursor-pointer rounded-md border px-3 text-sm transition-colors ${
                      target === c
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:border-input hover:text-foreground"
                    }`}
                  >
                    {c}
                  </button>
                ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <ShimmerButton
              disabled={!canGrade}
              onClick={() => call("full")}
              className="min-h-12 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading === "full" ? "Grading…" : "Grade it"}
            </ShimmerButton>
            {targetChanged && (
              <button
                type="button"
                disabled={!!loading}
                onClick={() => call("target")}
                className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-input px-5 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-40"
              >
                <RotateCw className="size-4" aria-hidden /> Re-aim
              </button>
            )}
            {!hasProfile && <p className="text-sm text-muted-foreground">Paste or upload first.</p>}
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-pen/30 bg-pen/5 px-4 py-3 text-sm text-pen">
              {error}
            </p>
          )}

          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-4"
                aria-live="polite"
              >
                <LabeledProgressIndicator labels={LOADING[mode]} progress="85%" intervalMs={1200} />
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <div ref={resultsRef} className="scroll-mt-8">
          {grade && (
            <div className="mt-12">
              <Results grade={grade} target={gradedTarget} retargeting={loading === "target"} />
            </div>
          )}
        </div>

        <HowGraded mode={mode} />
      </main>
    </MotionConfig>
  );
}
