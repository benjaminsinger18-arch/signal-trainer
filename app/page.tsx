"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { FileUp, X, RotateCw, Compass, Bookmark, Sparkles } from "lucide-react";
import { ContinuousTabs } from "@/components/continuous-tabs";
import { ShimmerButton } from "@/components/shimmer-button";
import { GradingProgress } from "@/components/grading-progress";
import { Results } from "@/components/results";
import { HowGraded } from "@/components/how-graded";
import { FitFinder } from "@/components/fit-finder";
import type { Grade, Mode, TargetGrade } from "@/lib/schema";
import { bookmarkletHref, takeProfileFromHash, type ProfileImages } from "@/lib/bookmarklet";
import { PhotoInput, type Screenshot } from "@/components/photo-input";
import { INDUSTRIES, LOCATIONS, targetText } from "@/lib/targets";
import { lastGrade, saveGrade, type HistoryEntry } from "@/lib/history";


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

type TabState = {
  text: string;
  file: FileState;
  images: ProfileImages;
  screenshot: Screenshot;
  grade: Grade | null;
  gradedTarget: string;
  gradedLocation: string;
  previous: HistoryEntry | null;
  note: string | null;
};

export default function Home() {
  const [mode, setMode] = useState<Mode>("resume");
  // "Find your fit" is a separate tool. The ranker stays mounted (hidden) so nothing is lost.
  const [view, setView] = useState<"grade" | "fit">("grade");
  const [text, setText] = useState("");
  const [file, setFile] = useState<FileState>(null);
  // LinkedIn only: image addresses from the bookmarklet, or a screenshot the user added.
  const [images, setImages] = useState<ProfileImages>({});
  const [screenshot, setScreenshot] = useState<Screenshot>(null);
  // The target is picked in steps: industry, then job, then (optional) location.
  const [industry, setIndustry] = useState("");
  const [job, setJob] = useState("");
  const [location, setLocation] = useState("");
  const target = targetText(industry, job);
  // The target starts as a guess read from the profile. Once he picks anything himself, it's his.
  const [guess, setGuess] = useState<"reading" | "done" | null>(null);
  const picked = useRef(false);
  const guessedFor = useRef("");
  const [gradedTarget, setGradedTarget] = useState("");
  const [gradedLocation, setGradedLocation] = useState("");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [loading, setLoading] = useState<"full" | "target" | null>(null);
  const [error, setError] = useState<string | null>(null);
  // What the server suggested when it refused the text: another tab, or grading anyway.
  const [errorFix, setErrorFix] = useState<{ kind: string; switchTo?: Mode } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [previous, setPrevious] = useState<HistoryEntry | null>(null);
  // The loader outlives the request by a beat so it can show 100%.
  const [run, setRun] = useState<{ id: number; mode: Mode; focus: "full" | "target"; pdf: boolean; done: boolean } | null>(null);
  // Each tab keeps its own input and results, so switching away and back loses nothing.
  // The target picks are shared: people usually grade both for the same job.
  const stash = useRef<Partial<Record<Mode, TabState>>>({});
  // The tab on screen right now, for a grade that finishes after the user switched away.
  const modeRef = useRef<Mode>(mode);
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
      const read = await readFile(f);
      setFile(read);
      if (read) guessTarget(read.pdfBase64 ? { pdfBase64: read.pdfBase64 } : { text: read.text });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // Fill the picker from the profile. Never grades: he checks it, then presses Grade it.
  async function guessTarget(src: { text?: string; pdfBase64?: string }) {
    const key = (src.pdfBase64 ?? src.text ?? "").slice(0, 2000);
    if (picked.current || !key || guessedFor.current === key) return;
    guessedFor.current = key;
    setGuess("reading");
    try {
      const res = await fetch("/api/target", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(src) });
      const g = await res.json();
      if (!res.ok || picked.current) return setGuess(null);
      setIndustry(g.industry);
      setJob(g.job);
      setLocation(g.location ?? "");
      setGuess("done");
    } catch {
      setGuess(null);
    }
  }
  const pickIndustry = (id: string) => {
    picked.current = true;
    setGuess(null);
    if (industry !== id) setJob("");
    setIndustry(id);
  };
  const pickJob = (j: string) => {
    picked.current = true;
    setGuess(null);
    setJob(j);
  };
  const pickLocation = (l: string) => {
    picked.current = true;
    setGuess(null);
    setLocation(l);
  };

  // A pasted profile: guess once he stops typing.
  useEffect(() => {
    if (file || text.trim().length < 300) return;
    const t = setTimeout(() => guessTarget({ text }), 900);
    return () => clearTimeout(t);
  }, [text, file]);

  // Overrides let the bookmarklet grade before React state has caught up.
  async function call(focus: "full" | "target", o?: { mode: Mode; text: string; target: string; images?: ProfileImages }, opts?: { mode?: Mode; force?: boolean }) {
    const m = o?.mode ?? opts?.mode ?? mode;
    const t = (o?.target ?? target).trim();
    setLoading(focus);
    setError(null);
    setErrorFix(null);
    setRun({ id: Date.now(), mode: m, focus, pdf: !o && Boolean(file?.pdfBase64), done: false });
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: m,
          focus,
          target: t,
          location: location.trim() || undefined,
          industry: industry || undefined,
          job: job.trim() || undefined,
          text: o ? o.text : file?.pdfBase64 ? undefined : profileText,
          pdfBase64: o ? undefined : file?.pdfBase64,
          force: opts?.force || undefined,
          images: m === "linkedin" ? (o?.images ?? images) : undefined,
          screenshotBase64: m === "linkedin" && !o ? screenshot?.data : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.kind === "wrongTab" || data.kind === "notProfile") setErrorFix({ kind: data.kind, switchTo: data.switchTo });
        throw new Error(data.error ?? "Broke. Try again.");
      }
      // He switched tabs while this ran: file the result under its own tab, not the one on screen.
      if (modeRef.current !== m) {
        const s = stash.current[m];
        if (s) {
          if (focus === "full") {
            s.previous = lastGrade(m);
            saveGrade(m, data as Grade, t);
            s.grade = data as Grade;
          } else if (s.grade) s.grade = { ...s.grade, ...(data as TargetGrade) };
          s.gradedTarget = t;
          s.gradedLocation = location.trim();
        }
        setRun(null);
        return;
      }
      if (focus === "full") {
        setPrevious(lastGrade(m));
        saveGrade(m, data as Grade, t);
        setGrade(data as Grade);
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      } else {
        setGrade((g) => (g ? { ...g, ...(data as TargetGrade) } : g));
      }
      setGradedTarget(t);
      setGradedLocation(location.trim());
      setRun((r) => (r ? { ...r, done: true } : r));
      setTimeout(() => setRun(null), 700);
    } catch (e) {
      if (modeRef.current === m) setError((e as Error).message);
      setRun(null);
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
    setMode("linkedin");
    modeRef.current = "linkedin";
    setFile(null);
    setText(profile.text);
    setImages(profile.images);
    setScreenshot(null);
    setGrade(null);
    // The target is only guessed from the profile (the paste effect fills it in), never graded on:
    // the job he wants may differ from what his profile says, so he checks it first.
    setNote(
      // Old bookmarks differ only in missing the images: if they came through, it's up to date enough.
      profile.outdated && !profile.images.photo && !profile.images.banner
        ? "Profile loaded. Your Grade my LinkedIn bookmark is an old copy, so your photo and banner weren't included. Drag the Grade my LinkedIn button to your bookmarks bar again to replace it. Check the target we filled in, then press Grade it."
        : "Profile loaded from LinkedIn. Check the target we filled in (change it if you're aiming somewhere else), then press Grade it."
    );
    setTimeout(() => document.querySelector<HTMLButtonElement>("#target-industry button")?.focus(), 50);
    // Runs once, on arrival.
  }, []);

  useEffect(() => {
    if (mode === "linkedin") bookmarkRef.current?.setAttribute("href", bookmarkletHref(window.location.origin));
  }, [mode]);

  function switchMode(id: string) {
    const next = id as Mode;
    if (next === mode) return;
    stash.current[mode] = { text, file, images, screenshot, grade, gradedTarget, gradedLocation, previous, note };
    const s = stash.current[next];
    setMode(next);
    modeRef.current = next;
    setText(s?.text ?? "");
    setFile(s?.file ?? null);
    setImages(s?.images ?? {});
    setScreenshot(s?.screenshot ?? null);
    setGrade(s?.grade ?? null);
    setGradedTarget(s?.gradedTarget ?? "");
    setGradedLocation(s?.gradedLocation ?? "");
    setPrevious(s?.previous ?? null);
    setNote(s?.note ?? null);
    setError(null);
    setErrorFix(null);
  }

  // Wrong tab: move the text over as-is (switchMode would clear it) and grade it there.
  function regradeAs(m: Mode) {
    setMode(m);
    modeRef.current = m;
    setGrade(null);
    setNote(null);
    call("full", undefined, { mode: m });
  }

  const targetChanged = grade && target && (target !== gradedTarget || location.trim() !== gradedLocation);

  const pill = (label: string, active: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-8 cursor-pointer rounded-md border px-2.5 text-[13px] transition-colors ${
        active ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:border-input hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
  const industryJobs = INDUSTRIES.find((i) => i.id === industry)?.jobs ?? [];

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-[88rem] px-4 pb-6 sm:px-6 lg:px-8 lg:pb-0">
        {view === "fit" && (
          <FitFinder
            onBack={() => {
              setView("grade");
              window.scrollTo({ top: 0 });
            }}
          />
        )}
        <div hidden={view === "fit"}>
        {/* On laptops and up, the header and input card fill exactly one screen: no scrolling until results. */}
        <div className="flex flex-col gap-6 pt-8 sm:pt-10 lg:h-dvh lg:max-h-[1000px] lg:min-h-[620px] lg:gap-5 lg:pb-6 lg:pt-7">
        <header className="grid shrink-0 gap-5 lg:grid-cols-[1fr_minmax(0,480px)] lg:items-start">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
              {TITLE[mode]}
              <br />
              Then fix it.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">{SUB[mode]}</p>
          </div>
          <div className="flex flex-col gap-3">
            <HowGraded mode={mode} />
            {/* A separate tool, set apart from the Resume/LinkedIn tabs on purpose. */}
            <button
              type="button"
              onClick={() => {
                setView("fit");
                window.scrollTo({ top: 0 });
              }}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-input px-5 py-3 text-left text-sm transition-colors hover:border-foreground"
            >
              <Compass className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span>
                <span className="text-muted-foreground">Not sure what to aim for? </span>
                <span className="font-semibold">Find your fit →</span>
              </span>
            </button>
          </div>
        </header>

        <section className="grid gap-6 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-7 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
          {/* Left: what's being graded. The paste box stretches to fill the card. */}
          <div className="flex flex-col gap-4 lg:min-h-0">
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

            {mode === "linkedin" && (
              <div className="space-y-4 rounded-xl border-2 border-pass/60 bg-pass/5 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-pass px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">Fastest</span>
                  <p className="text-base font-semibold">Skip the copy-paste. Grade it in one click.</p>
                </div>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <a
                    ref={bookmarkRef}
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setNote("Drag the button to your bookmarks bar (don't click it here), then click it on your LinkedIn profile.");
                    }}
                    title="Drag me to your bookmarks bar"
                    className="inline-flex min-h-12 shrink-0 cursor-grab items-center justify-center gap-2 rounded-lg bg-foreground px-5 text-base font-semibold text-background shadow-md ring-4 ring-pass/25 transition-transform hover:-translate-y-0.5 active:cursor-grabbing"
                  >
                    <Bookmark className="size-4" aria-hidden /> Grade my LinkedIn
                  </a>
                  <ol className="space-y-1 text-sm">
                    <li><span className="font-semibold text-pass">1.</span> <span className="font-medium">Drag</span> the button to your bookmarks bar <span className="text-muted-foreground">(Cmd+Shift+B shows it)</span></li>
                    <li><span className="font-semibold text-pass">2.</span> Open your own LinkedIn profile</li>
                    <li><span className="font-semibold text-pass">3.</span> <span className="font-medium">Click the bookmark.</span> It reads everything, photo and banner too</li>
                  </ol>
                </div>
                <p className="text-xs text-muted-foreground">Added it before? Drag it again to update. Works on a computer, not a phone.</p>
              </div>
            )}

            <div className="flex flex-col gap-2 lg:min-h-0 lg:flex-1">
              <label htmlFor="profile" className="text-sm font-medium">
                {mode === "linkedin" ? "Or paste it" : COPY[mode].label}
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
                  className={`flex flex-col rounded-lg border transition-colors focus-within:border-foreground lg:min-h-0 lg:flex-1 ${dragging ? "border-foreground bg-secondary" : "border-input"}`}
                >
                  <textarea
                    id="profile"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={COPY[mode].placeholder}
                    rows={10}
                    className="w-full resize-y rounded-t-lg lg:min-h-0 lg:flex-1 lg:resize-none bg-transparent p-4 text-base outline-none placeholder:text-muted-foreground/70 focus-visible:outline-none"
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

          </div>

          {/* Right: the job, the button, and progress */}
          <div className="space-y-5 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-border lg:pl-10">
            {note && <p className="rounded-lg bg-secondary px-4 py-3 text-sm">{note}</p>}

            {/* Target: industry, then job, then an optional location. Each step opens the next. */}
            <div className="space-y-4">
              {guess === "reading" && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Sparkles className="size-4 animate-pulse" aria-hidden /> Reading your profile to fill in the target…
                </p>
              )}
              {guess === "done" && (
                <p className="flex items-start gap-2 rounded-lg border border-pass/40 bg-pass/5 px-3 py-2 text-sm">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-pass" aria-hidden />
                  <span>
                    <span className="font-medium">Filled in from your {mode === "linkedin" ? "LinkedIn" : "resume"}.</span> Aiming somewhere else? Change it, then
                    press Grade it.
                  </span>
                </p>
              )}
              <fieldset className="space-y-2">
                <legend className="pb-2 text-sm font-medium">Target industry</legend>
                <div id="target-industry" className="flex flex-wrap gap-1.5">
                  {INDUSTRIES.map((i) =>
                    pill(i.label, industry === i.id, () => pickIndustry(i.id))
                  )}
                </div>
              </fieldset>
              {industry && (
                <fieldset className="space-y-2">
                  <legend className="pb-2 text-sm font-medium">Target job</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {industryJobs.map((j) => pill(j, job === j, () => pickJob(j)))}
                    <input
                      aria-label="Other job"
                      value={industryJobs.includes(job) ? "" : job}
                      onChange={(e) => pickJob(e.target.value)}
                      placeholder="Other job"
                      maxLength={80}
                      className="min-h-8 w-36 rounded-md border border-border bg-transparent px-2.5 text-[13px] outline-none focus:border-foreground"
                    />
                  </div>
                </fieldset>
              )}
              {job.trim().length > 1 && (
                <fieldset className="space-y-2">
                  <legend className="pb-2 text-sm font-medium">
                    Location <span className="font-normal text-muted-foreground">(optional, sets how tough the benchmark is)</span>
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {LOCATIONS.map((l) => pill(l, location === l, () => pickLocation(location === l ? "" : l)))}
                    <input
                      aria-label="Other location"
                      value={LOCATIONS.includes(location) ? "" : location}
                      onChange={(e) => pickLocation(e.target.value)}
                      placeholder="Other city"
                      maxLength={60}
                      className="min-h-8 w-32 rounded-md border border-border bg-transparent px-2.5 text-[13px] outline-none focus:border-foreground"
                    />
                  </div>
                </fieldset>
              )}
            </div>

            {mode === "linkedin" && <PhotoInput images={images} screenshot={screenshot} onScreenshot={setScreenshot} />}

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
              <div role="alert" className="space-y-3 rounded-lg border border-pen/30 bg-pen/5 px-4 py-3 text-sm text-pen">
                <p>{error}</p>
                {errorFix && (
                  <div className="flex flex-wrap gap-2">
                    {errorFix.switchTo && (
                      <button
                        type="button"
                        onClick={() => regradeAs(errorFix.switchTo!)}
                        className="inline-flex min-h-9 cursor-pointer items-center rounded-md bg-foreground px-3 text-xs font-medium text-background hover:opacity-90"
                      >
                        Grade it as a {errorFix.switchTo === "linkedin" ? "LinkedIn" : "resume"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => call("full", undefined, { force: true })}
                      className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-pen/40 px-3 text-xs font-medium text-pen hover:bg-pen/10"
                    >
                      {errorFix.switchTo ? `No, grade it as a ${mode === "linkedin" ? "LinkedIn" : "resume"}` : "Grade anyway"}
                    </button>
                  </div>
                )}
              </div>
            )}

            <AnimatePresence>
              {run && (
                <motion.div
                  key={run.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-lg border border-border p-4"
                >
                  <GradingProgress mode={run.mode} focus={run.focus} pdf={run.pdf} done={run.done} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        </div>

        <div ref={resultsRef} className="scroll-mt-8 [&:not(:empty)]:pb-24">
          {grade && (
            <div className="mt-10">
              <Results grade={grade} target={gradedTarget} retargeting={loading === "target"} previous={previous} profileText={file?.pdfBase64 ? undefined : profileText} />
            </div>
          )}
        </div>
        </div>
      </main>
    </MotionConfig>
  );
}
