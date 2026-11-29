"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { FileUp, X, RotateCw } from "lucide-react";
import { ContinuousTabs } from "@/components/continuous-tabs";
import { ShimmerButton } from "@/components/shimmer-button";
import { LabeledProgressIndicator } from "@/components/labeled-progress-indicator";
import { Results } from "@/components/results";
import type { Grade, Mode, TargetGrade } from "@/lib/schema";

const TARGET_CHIPS = [
  "Founding ops at a seed-stage AI startup",
  "Middle-market investment banking analyst",
  "Enterprise sales at a B2B SaaS company",
  "Product manager at a consumer app",
];

const LOADING = ["Reading", "Counting numbers", "Finding “responsible for”", "Checking Ben"];

const COPY: Record<Mode, { label: string; placeholder: string; hint: string }> = {
  resume: {
    label: "Resume",
    placeholder: "Paste it.",
    hint: "Or drop a PDF / .docx",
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
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-16">
      {/* Hero */}
      <header className="space-y-6">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground"
        >
          <span className="size-2 rounded-full bg-flesh" /> Built by Ben for Sam.
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="font-heading text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl"
        >
          Grade your resume.
          <span className="block text-flesh">Then fix it.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="max-w-2xl text-lg leading-relaxed text-muted-foreground"
        >
          Signal · Agency · Ownership. Aimed at the job you want.
        </motion.p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Signal", "Numbers. Wins."],
            ["Agency", "What you started."],
            ["Ownership", "What you owned."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl border border-border bg-card/50 p-4">
              <p className="font-heading font-semibold">{t}</p>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </header>

      {/* Input */}
      <section className="mt-12 space-y-6 rounded-3xl border border-border bg-card/60 p-4 backdrop-blur sm:p-8">
        <div className="flex justify-center">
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
            <div className="flex items-center justify-between rounded-xl border border-rind/40 bg-rind/5 px-4 py-3 text-sm">
              <span className="truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => setFile(null)}
                className="ml-3 rounded p-1 text-muted-foreground hover:text-foreground"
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
              className={`rounded-xl border transition-colors ${dragging ? "border-flesh bg-flesh/5" : "border-input"}`}
            >
              <textarea
                id="profile"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={COPY[mode].placeholder}
                rows={9}
                className="w-full resize-y rounded-t-xl bg-transparent p-4 text-sm outline-none placeholder:text-muted-foreground/70"
              />
              <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
                <span>{COPY[mode].hint}</span>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 hover:text-foreground"
                >
                  <FileUp className="size-3.5" /> Upload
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

        <div className="space-y-2">
          <label htmlFor="target" className="text-sm font-medium">
            Target job
          </label>
          <input
            id="target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Role · stage · industry"
            maxLength={200}
            className="w-full rounded-xl border border-input bg-transparent px-4 py-3 text-sm outline-none focus:border-flesh"
          />
          <div className="flex flex-wrap gap-2">
            {TARGET_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setTarget(c)}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:border-flesh/60 hover:text-foreground"
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <ShimmerButton disabled={!canGrade} onClick={() => call("full")} className="disabled:opacity-40">
            Grade it
          </ShimmerButton>
          {targetChanged && (
            <button
              type="button"
              disabled={!!loading}
              onClick={() => call("target")}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-rind/50 px-5 py-3 text-sm font-medium text-rind hover:bg-rind/10 disabled:opacity-40"
            >
              <RotateCw className="size-4" /> Re-aim
            </button>
          )}
          {!hasProfile && <p className="text-xs text-muted-foreground">Paste or upload first.</p>}
        </div>

        {error && <p className="rounded-lg border border-flesh/40 bg-flesh/10 px-4 py-3 text-sm">{error}</p>}

        <AnimatePresence>
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-6">
              <LabeledProgressIndicator labels={LOADING} progress="85%" intervalMs={1800} />
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <div ref={resultsRef} className="scroll-mt-8">
        {grade && (
          <div className="mt-16">
            <Results grade={grade} target={gradedTarget} retargeting={loading === "target"} />
          </div>
        )}
      </div>

    </main>
  );
}
