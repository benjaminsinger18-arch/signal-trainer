"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { FileUp, X, RotateCw } from "lucide-react";
import { ContinuousTabs } from "@/components/continuous-tabs";
import { ShimmerButton } from "@/components/shimmer-button";
import { LabeledProgressIndicator } from "@/components/labeled-progress-indicator";
import { Results } from "@/components/results";
import { HowGraded } from "@/components/how-graded";
import type { Grade, Mode, TargetGrade } from "@/lib/schema";
import { PILLARS } from "@/lib/pillars";
import { bookmarkletHref, takeProfileFromHash } from "@/lib/bookmarklet";
import { lastGrade, saveGrade, type HistoryEntry } from "@/lib/history";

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
    placeholder: "Open your profile, Cmd+A, Cmd+C, paste it here.",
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
  const [note, setNote] = useState<string | null>(null);
  const [previous, setPrevious] = useState<HistoryEntry | null>(null);
  const bookmarkRef = useRef<HTMLAnchorElement>(null);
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

  // Overrides let the bookmarklet grade before React state has caught up.
  async function call(focus: "full" | "target", o?: { mode: Mode; text: string; target: string }) {
    const m = o?.mode ?? mode;
    const t = (o?.target ?? target).trim();
    setLoading(focus);
    setError(null);
    try {
      localStorage.setItem("sc-target", t);
    } catch {}
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: m,
          focus,
          target: t,
          text: o ? o.text : file?.pdfBase64 ? undefined : profileText,
          pdfBase64: o ? undefined : file?.pdfBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Broke. Try again.");
      if (focus === "full") {
        setPrevious(lastGrade(m));
        saveGrade(m, data as Grade, t);
        setGrade(data as Grade);
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      } else {
        setGrade((g) => (g ? { ...g, ...(data as TargetGrade) } : g));
      }
      setGradedTarget(t);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  // Arrived from the "Grade my LinkedIn" bookmarklet: load the profile, grade it if we know the target.
  useEffect(() => {
    const profile = takeProfileFromHash();
    // React won't render a javascript: href, so set it on the element directly.
    bookmarkRef.current?.setAttribute("href", bookmarkletHref(window.location.origin));
    if (!profile) return;
    let saved = "";
    try {
      saved = localStorage.getItem("sc-target") ?? "";
    } catch {}
    setMode("linkedin");
    setFile(null);
    setText(profile);
    setGrade(null);
    if (saved.length > 1) {
      setTarget(saved);
      setNote("Profile loaded from LinkedIn. Grading it for your last target job.");
      call("full", { mode: "linkedin", text: profile, target: saved });
    } else {
      setNote("Profile loaded from LinkedIn. Pick a target job, then press Grade it.");
    }
    // Runs once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode === "linkedin") bookmarkRef.current?.setAttribute("href", bookmarkletHref(window.location.origin));
  }, [mode]);

  function switchMode(id: string) {
    setMode(id as Mode);
    setNote(null);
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
          <a
            href="#how"
            onClick={() => {
              const d = document.getElementById("how") as HTMLDetailsElement | null;
              if (d) d.open = true;
            }}
            className="inline-block text-sm font-medium underline decoration-border underline-offset-4 hover:decoration-foreground">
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
              activeId={mode}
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
            <div className="flex flex-col gap-3 rounded-lg border border-dashed border-input px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">Skip the copy-paste.</span> Drag this to your bookmarks bar, then click it on your own
                LinkedIn profile.
              </p>
              <a
                ref={bookmarkRef}
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setNote("Drag the button to your bookmarks bar, then click it on your LinkedIn profile.");
                }}
                className="inline-flex min-h-10 shrink-0 cursor-grab items-center justify-center rounded-md bg-foreground px-4 font-medium text-background"
              >
                Grade my LinkedIn
              </a>
            </div>
          )}

          {note && <p className="rounded-lg bg-secondary px-4 py-3 text-sm">{note}</p>}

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
              <Results grade={grade} target={gradedTarget} retargeting={loading === "target"} previous={previous} />
            </div>
          )}
        </div>

        <HowGraded mode={mode} />
      </main>
    </MotionConfig>
  );
}
