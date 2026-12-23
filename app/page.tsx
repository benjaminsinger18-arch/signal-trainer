"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import {
  FileUp, X, Compass, FileText, Landmark, Briefcase, Cpu, Rocket, ShoppingBag, HeartPulse, Factory, Building2,
  Clapperboard, GraduationCap, Scale, Loader2, Square, type LucideIcon,
} from "lucide-react";
import { TextShimmer } from "@/components/text-shimmer";

// One mark and one ink per industry, so the picker reads at a glance.
const INDUSTRY_MARK: Record<string, [LucideIcon, string]> = {
  finance: [Landmark, "#2e6be6"],
  consulting: [Briefcase, "#7a4fe0"],
  bigtech: [Cpu, "#0e8c83"],
  startups: [Rocket, "#d6407f"],
  consumer: [ShoppingBag, "#c77a0a"],
  healthcare: [HeartPulse, "#d92d20"],
  industrial: [Factory, "#475467"],
  realestate: [Building2, "#067647"],
  media: [Clapperboard, "#b54708"],
  education: [GraduationCap, "#0e7490"],
  public: [Scale, "#1d4ed8"],
};
import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { PlainButton } from "@/components/plain-button";
import { GradingProgress } from "@/components/grading-progress";
import { Results } from "@/components/results";
import { HowGraded } from "@/components/how-graded";
import { FitFinder } from "@/components/fit-finder";
import type { Grade, Mode, TargetGrade } from "@/lib/schema";
import { LinkedInImport, useDemo } from "@/components/linkedin-import";
import { bookmarkletHref, takeProfileFromHash, type ProfileImages } from "@/lib/bookmarklet";
import { PhotoInput, type Screenshot } from "@/components/photo-input";
import { EXEMPLAR_SOURCES } from "@/lib/exemplars";
import { jumpTo } from "@/lib/jump";
import { compareProfiles, type Compared } from "@/lib/mismatch";
import type { FitPick } from "@/lib/fit";
import { parseLinkedIn, profileOnly } from "@/lib/linkedin";
import { withFit } from "@/lib/pillars";
import { INDUSTRY_PILLS, LOCATIONS, UNDECIDED_INDUSTRY, UNDECIDED_JOB, industryFor, isAnyIndustry, jobsFor, targetText } from "@/lib/targets";
import { nichesFor } from "@/lib/niches";
import { cacheGrade, cachedGrade, cacheTarget, cachedTarget, contentOf, lastGrade, profileKey, saveGrade, type HistoryEntry } from "@/lib/history";
import { loadSession, saveSession } from "@/lib/session";


const TITLE: Record<Mode, string> = { resume: "Grade your resume.", linkedin: "Grade your LinkedIn." };

const COPY: Record<Mode, { label: string; placeholder: string }> = {
  resume: {
    label: "Resume",
    placeholder: "Paste it.",
  },
  linkedin: {
    label: "LinkedIn",
    placeholder: "Cmd+A, Cmd+C on your profile, paste here.",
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

// Under this it's a stray word, not a posting.
const POST_MIN = 40;
// Text out of an uploaded PDF, read in the browser, for the resume vs LinkedIn check.
const pdfTexts = new Map<string, Promise<string>>();
function pdfToText(b64: string) {
  let t = pdfTexts.get(b64);
  if (!t) {
    t = (async () => {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
      return (await extractText(pdf, { mergePages: true })).text;
    })().catch(() => "");
    pdfTexts.set(b64, t);
  }
  return t;
}

type TabState = {
  text: string;
  file: FileState;
  images: ProfileImages;
  screenshot: Screenshot;
  grade: Grade | null;
  gradedTarget: string;
  gradedLocation: string;
  gradedPost?: string;
  previous: HistoryEntry | null;
  note: string | null;
};

type Session = {
  tabs: Partial<Record<Mode, TabState>>;
  target: { industry: string; job: string; niche: string; location: string; post?: string; picked: boolean };
};

// A reload comes back to the last tab: Resume, LinkedIn or Find your fit.
const MODE_KEY = "st-mode";
const VIEW_KEY = "st-view";

export default function Home() {
  const [mode, setModeState] = useState<Mode>("resume");
  // "Find your fit" is a separate tool. The ranker stays mounted (hidden) so nothing is lost.
  const [view, setViewState] = useState<"grade" | "fit">("grade");
  const setMode = (m: Mode) => {
    setModeState(m);
    localStorage.setItem(MODE_KEY, m);
  };
  const setView = (v: "grade" | "fit") => {
    setViewState(v);
    localStorage.setItem(VIEW_KEY, v);
  };
  const [text, setText] = useState("");
  const [file, setFile] = useState<FileState>(null);
  // LinkedIn only: image addresses from the bookmarklet, or a screenshot the user added.
  const [images, setImages] = useState<ProfileImages>({});
  const [screenshot, setScreenshot] = useState<Screenshot>(null);
  // The target is picked in steps: industry, then job, then (optional) location.
  const [industry, setIndustry] = useState("");
  const [job, setJob] = useState("");
  const [niche, setNiche] = useState("");
  const [location, setLocation] = useState("");
  // The box keeps what he types; the grade uses it once he leaves the box, so typing never re-grades.
  const [postDraft, setPostDraft] = useState("");
  const [postSaved, setPost] = useState("");
  const post = postSaved.trim().length >= POST_MIN ? postSaved.trim().slice(0, 8000) : "";
  const target = targetText(industry, job, niche);
  const aimOf = (t: string) => [t, location.trim(), post].join("|");
  // The target starts as a guess read from the profile. Once he picks anything himself, it's his.
  const picked = useRef(false);
  // Set once a guess lands: grade right away on it. He can change the target and grade again.
  const [autoGrade, setAutoGrade] = useState(false);
  const guessedFor = useRef("");
  const [guessing, setGuessing] = useState(false);
  const [gradedTarget, setGradedTarget] = useState("");
  const [gradedLocation, setGradedLocation] = useState("");
  const [gradedPost, setGradedPost] = useState("");
  const [compared, setCompared] = useState<Compared | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [loading, setLoading] = useState<"full" | "target" | null>(null);
  const [error, setError] = useState<string | null>(null);
  // What the server suggested when it refused the text: another tab, or grading anyway.
  const [errorFix, setErrorFix] = useState<{ kind: string; switchTo?: Mode } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [previous, setPrevious] = useState<HistoryEntry | null>(null);
  // The loader outlives the request by a beat so it can show 100%.
  const [run, setRun] = useState<{ id: number; mode: Mode; focus: "full" | "target"; pdf: boolean; done: boolean; retry?: boolean } | null>(null);
  // Each tab keeps its own input and results, so switching away and back loses nothing.
  // The target picks are shared: people usually grade both for the same job.
  const stash = useRef<Partial<Record<Mode, TabState>>>({});
  // The tab on screen right now, for a grade that finishes after the user switched away.
  const modeRef = useRef<Mode>(mode);
  const bookmarkRef = useRef<HTMLAnchorElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  // The target a running re-grade is for, and the last one that failed (not retried on its own).
  const aimingFor = useRef("");
  const failedAim = useRef("");
  // The day's free grades ran out on this exact profile and target: no point asking again before the reset.
  const [out, setOut] = useState<{ aim: string; until: number } | null>(null);
  // Saving starts once a refresh has been restored, so an empty first render never overwrites it.
  const [ready, setReady] = useState(false);
  const arrived = useRef(false);

  const profileText = file?.text ?? text;
  const hasProfile = Boolean(file?.pdfBase64 || profileText.trim().length > 40);
  const demo = useDemo(hasProfile);
  const outAim = (m: Mode, t: string) => [m, aimOf(t), profileText.length, file?.name ?? ""].join("|");
  const canGrade = hasProfile && target.trim().length > 1 && !loading && out?.aim !== outAim(mode, target.trim());

  // What's still empty, named next to the button.
  const missing = [!hasProfile && "Paste", !industry.trim() && "Industry", job.trim().length < 2 && "Job"].filter(Boolean);
  // Phones have no Cmd key. Set after mount so the server and first render match.
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(pointer: coarse)").matches), []);

  // From the results: back to the input with the old text selected, so a paste replaces it.
  function gradeAgain() {
    if (file) return inputRef.current?.click();
    jumpTo("profile", "center");
    const box = document.getElementById("profile") as HTMLTextAreaElement | null;
    box?.focus({ preventScroll: true });
    box?.select();
  }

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

  // Shown when the target guess fails; cleared once a grade starts.
  const NO_GUESS = "Couldn't guess your target. Pick one above and press Grade.";
  // Fill the picker from the profile, then grade on it. He can change the target and grade again.
  async function guessTarget(src: { text?: string; pdfBase64?: string }) {
    const key = (src.pdfBase64 ?? src.text ?? "").slice(0, 2000);
    if (picked.current || !key || guessedFor.current === key) return;
    guessedFor.current = key;
    setGuessing(true);
    try {
      // Same profile, same guess: a re-guess could land on another target and move the grade.
      const k = await profileKey(["target", contentOf(mode, src.text, src.pdfBase64)]);
      let g = cachedTarget(k);
      if (!g) {
        // The server reads 20k characters at most; a whole LinkedIn page can be far longer.
        const send = src.text ? { text: src.text.slice(0, 20000) } : src;
        // The free model is often busy for a few seconds: ask again before giving up.
        for (let attempt = 0; attempt < 3 && !picked.current; attempt++) {
          if (attempt) await new Promise((r) => setTimeout(r, 6_000 * attempt));
          try {
            const res = await fetch("/api/target", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(send), signal: AbortSignal.timeout(30_000) });
            g = res.ok ? await res.json().catch(() => null) : null;
          } catch {
            g = null;
          }
          if (g) break;
        }
        if (!g) {
          guessedFor.current = "";
          // Without a guess nothing grades on its own: say so instead of sitting still.
          if (!picked.current) setNote(NO_GUESS);
          return;
        }
        cacheTarget(k, g!);
      }
      if (!g || picked.current) return;
      setIndustry(g.industry);
      setJob(g.job);
      setNiche(g.niche ?? "");
      setLocation(g.location ?? "");
      setAutoGrade(true);
    } catch {
      // No guess: he picks the target himself, or the next edit tries again.
      guessedFor.current = "";
    } finally {
      setGuessing(false);
    }
  }
  // An id from the list, or what he typed in the Other box. Typing in the box keeps his job.
  const pickIndustry = (id: string) => {
    picked.current = true;
    const listed = (x: string) => industryFor(x) || isAnyIndustry(x);
    if (industry !== id && (listed(id) || listed(industry))) {
      setJob("");
      setNiche("");
    }
    setIndustry(id);
  };
  const pickJob = (j: string) => {
    picked.current = true;
    if (j !== job) setNiche("");
    setJob(j);
  };
  const pickNiche = (n: string) => {
    picked.current = true;
    setNiche(n);
  };
  const pickLocation = (l: string) => {
    picked.current = true;
    setLocation(l);
  };

  // Dev only: ?fixture=resume|linkedin loads a saved grade from public/__fixtures (gitignored).
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const f = new URLSearchParams(window.location.search).get("fixture");
    if (!f) return;
    fetch(`/__fixtures/${f}-grade.json`)
      .then((r) => r.json())
      .then((g) => {
        setMode(f === "linkedin" ? "linkedin" : "resume");
        setGradedTarget("GTM (Sales, Partnerships, Success) at a venture-backed startup");
        setGrade({ ...g, mode: f === "linkedin" ? "linkedin" : "resume" });
      });
  }, []);

  useEffect(() => {
    if (!autoGrade) return;
    setAutoGrade(false);
    if (!loading) call("full");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoGrade]);

  // A pasted profile: guess once he stops typing.
  useEffect(() => {
    if (file || text.trim().length < 300) return;
    const t = setTimeout(() => guessTarget({ text }), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, file]);

  // Overrides let the bookmarklet grade before React state has caught up.
  async function call(focus: "full" | "target", o?: { mode: Mode; text: string; target: string; images?: ProfileImages }, opts?: { mode?: Mode; force?: boolean; noAbout?: boolean }) {
    const m = o?.mode ?? opts?.mode ?? mode;
    // LinkedIn loads About late, so a read can miss it. Ask before grading a profile without one.
    if (m === "linkedin" && focus === "full" && !opts?.noAbout && !opts?.force && (o || !file?.pdfBase64)) {
      const p = parseLinkedIn(profileOnly(o?.text ?? profileText));
      if (p.sections.includes("experience") && (!p.about || /^accessibility\b/i.test(p.about))) {
        setError("No About found.");
        setErrorFix({ kind: "noAbout" });
        return;
      }
    }
    const t = (o?.target ?? target).trim();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(focus);
    aimingFor.current = aimOf(t);
    setError(null);
    setErrorFix(null);
    setNote((n) => (n === NO_GUESS ? null : n));
    setRun({ id: Date.now(), mode: m, focus, pdf: !o && Boolean(file?.pdfBase64), done: false });
    try {
      const body = {
        mode: m,
        focus,
        target: t,
        location: location.trim() || undefined,
        industry: industry || undefined,
        job: job.trim() || undefined,
        niche: niche.trim() || undefined,
        jobPost: post || undefined,
        text: o ? o.text : file?.pdfBase64 ? undefined : profileText,
        pdfBase64: o ? undefined : file?.pdfBase64,
        force: opts?.force || undefined,
        images: m === "linkedin" ? (o?.images ?? images) : undefined,
        screenshotBase64: m === "linkedin" && !o ? screenshot?.data : undefined,
      };
      // What the grade depends on. LinkedIn: only the parts he wrote, so post ages,
      // sidebars and image links don't count as a change.
      // A retarget is cached too: same profile + same target = same fit, never a new roll.
      const content = contentOf(m, body.text, body.pdfBase64);
      // LinkedIn is v9: career stage, years ramp, yes/no proof caps, early-career cap (2026-12-17). Saved
      // grades from the old scale don't match and regrade. The null holds an old slot so saved resume grades still match.
      const v = m === "linkedin" ? 9 : 5;
      // LinkedIn image links carry a rotating expiry and signature (?e=...&t=...): the same photo
      // gets a new link every few days. The path names the image, so the key keeps only that.
      const stable = (u?: string) => (u && u !== "none" ? u.split("?")[0] : u);
      const imageKey = body.images ? { photo: stable(body.images.photo), banner: stable(body.images.banner) } : null;
      const key = await profileKey([(focus === "full" ? "g" : "t") + v, m, t, body.location, body.industry, body.job, content, body.screenshotBase64 ?? null, imageKey, null, ...(body.niche ? [body.niche] : []), ...(post ? [`post:${post}`] : [])]);
      const hit = cachedGrade<Grade | TargetGrade>(m, key);
      // The free model allows a few requests a minute. Another tab (or person) grading at the same
      // time can fill it: wait and ask again instead of failing.
      let res: Response | null = null;
      for (let attempt = 0; !hit && attempt < 2; attempt++) {
        if (attempt) {
          // Say so before waiting: never a silent restart.
          setRun((r) => (r ? { ...r, retry: true } : r));
          await new Promise((r) => setTimeout(r, 12_000));
          if (ctrl.signal.aborted) return;
        }
        res = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        if (![429, 502, 503, 504].includes(res.status)) break;
        // The day's quota is gone: waiting won't help.
        if ((await res.clone().json().catch(() => ({}))).kind === "daily") break;
      }
      // A timeout comes back as a plain-text page, not JSON.
      const data = hit ?? (await res!.json().catch(() => ({ error: "The grader took too long. Try again." })));
      if (ctrl.signal.aborted) return;
      if (res && !res.ok) {
        if (data.kind === "wrongTab" || data.kind === "notProfile") setErrorFix({ kind: data.kind, switchTo: data.switchTo });
        if (data.kind === "daily" && data.resetAt) setOut({ aim: outAim(m, t), until: Date.parse(data.resetAt) });
        if (data.kind === "daily" && data.resetAt)
          throw new Error(`${data.error} Back at ${new Date(data.resetAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`);
        throw new Error(data.error ?? "Broke. Try again.");
      }
      // A backup grade scores differently: show it, but never save it or compare it with his others.
      const backup = Boolean((data as Grade).backup);
      if (!hit && !backup) cacheGrade(m, key, data as Grade | TargetGrade);
      // He switched tabs while this ran: file the result under its own tab, not the one on screen.
      if (modeRef.current !== m) {
        const s = stash.current[m];
        if (s) {
          if (focus === "full") {
            s.previous = backup ? null : lastGrade(m, t);
            if (!backup) saveGrade(m, data as Grade, t);
            s.grade = data as Grade;
          } else if (s.grade) s.grade = withFit(s.grade, data as TargetGrade);
          s.gradedTarget = t;
          s.gradedLocation = location.trim();
          s.gradedPost = post;
        }
        setRun(null);
        return;
      }
      if (focus === "full") {
        setPrevious(backup ? null : lastGrade(m, t));
        if (!backup) saveGrade(m, data as Grade, t);
        setGrade(data as Grade);
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      } else {
        setGrade((g) => (g ? withFit(g, data as TargetGrade) : g));
      }
      setGradedTarget(t);
      setGradedLocation(location.trim());
      setGradedPost(post);
      setRun((r) => (r ? { ...r, done: true } : r));
      setTimeout(() => setRun(null), 700);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      failedAim.current = aimOf(t);
      if (modeRef.current === m) setError((e as Error).message);
      setRun(null);
    } finally {
      if (abortRef.current === ctrl) {
        abortRef.current = null;
        setLoading(null);
      }
    }
  }

  function stop() {
    // Stopped means stopped: this target isn't graded again until he changes it or presses Grade it.
    failedAim.current = aimOf(target.trim());
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(null);
    setRun(null);
  }

  // Arrived from the "Grade my LinkedIn" bookmarklet: load the profile, grade it if we know the target.
  useEffect(() => {
    if (arrived.current) return;
    arrived.current = true;
    const profile = takeProfileFromHash();
    const saved = loadSession<Session>();
    stash.current = saved?.tabs ?? {};
    setReady(true);
    // React won't render a javascript: href, so set it on the element directly.
    bookmarkRef.current?.setAttribute("href", bookmarkletHref(window.location.origin));
    if (!profile) {
      const m = localStorage.getItem(MODE_KEY);
      const on: Mode = m === "linkedin" ? "linkedin" : "resume";
      setModeState(on);
      modeRef.current = on;
      const s = stash.current[on];
      if (saved) {
        const { industry, job, niche, location, post = "", picked: his } = saved.target;
        setPost(post);
        setPostDraft(post);
        setIndustry(industry);
        setJob(job);
        setNiche(niche);
        setLocation(location);
        picked.current = his;
        // It already has its target: a refresh never guesses or grades again.
        if (industry && s) guessedFor.current = (s.file?.pdfBase64 ?? s.file?.text ?? s.text).slice(0, 2000);
      }
      if (s) showTab(s);
      if (localStorage.getItem(VIEW_KEY) === "fit") setViewState("fit");
      return;
    }
    setMode("linkedin");
    modeRef.current = "linkedin";
    setFile(null);
    setText(profile.text);
    setImages(profile.images);
    setScreenshot(null);
    setGrade(null);
    // The target is guessed from the profile (the paste effect fills it in) and graded right away;
    // he can change it and grade again.
    setNote(
      // Old bookmarks miss newer reads (images): ask for the new one.
      profile.outdated ? "Old bookmark. Drag Grade my LinkedIn to your bookmarks bar again." : null
    );
    setTimeout(() => document.querySelector<HTMLButtonElement>("#target-industry button")?.focus(), 50);
    // Runs once, on arrival.
  }, []);

  useEffect(() => {
    if (mode === "linkedin") bookmarkRef.current?.setAttribute("href", bookmarkletHref(window.location.origin));
  }, [mode]);

  // Keep what's on screen for a refresh.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(
      () =>
        saveSession<Session>({
          tabs: { ...stash.current, [mode]: { text, file, images, screenshot, grade, gradedTarget, gradedLocation, gradedPost, previous, note: null } },
          target: { industry, job, niche, location, post: postSaved, picked: picked.current },
        }),
      250
    );
    return () => clearTimeout(t);
  }, [ready, mode, text, file, images, screenshot, grade, gradedTarget, gradedLocation, gradedPost, previous, industry, job, niche, location, postSaved, run]);

  // The daily limit reset: Grade it works again.
  useEffect(() => {
    if (!out) return;
    const t = setTimeout(() => {
      setOut(null);
      setError(null);
    }, Math.max(0, out.until - Date.now()));
    return () => clearTimeout(t);
  }, [out]);

  function showTab(s?: TabState) {
    setText(s?.text ?? "");
    setFile(s?.file ?? null);
    setImages(s?.images ?? {});
    setScreenshot(s?.screenshot ?? null);
    setGrade(s?.grade ?? null);
    setGradedTarget(s?.gradedTarget ?? "");
    setGradedLocation(s?.gradedLocation ?? "");
    setGradedPost(s?.gradedPost ?? "");
    setPrevious(s?.previous ?? null);
    setNote(s?.note ?? null);
  }

  function switchMode(id: string) {
    const next = id as Mode;
    if (next === mode) return;
    stash.current[mode] = { text, file, images, screenshot, grade, gradedTarget, gradedLocation, gradedPost, previous, note };
    const s = stash.current[next];
    setMode(next);
    modeRef.current = next;
    showTab(s);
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

  const targetChanged = grade && target && (target !== gradedTarget || location.trim() !== gradedLocation || post !== gradedPost);

  // A new target or location re-grades on its own once he stops picking.
  useEffect(() => {
    const aim = aimOf(target);
    // Once he picks something else, a target that failed or was stopped may run again.
    if (failedAim.current !== aim) failedAim.current = "";
    if (!targetChanged || autoGrade || !hasProfile || loading === "full" || failedAim.current === aim || (loading === "target" && aimingFor.current === aim)) return;
    const t = setTimeout(() => {
      abortRef.current?.abort();
      call("target");
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, location, post, gradedTarget, gradedLocation, gradedPost, loading, autoGrade, hasProfile]);

  // Both tabs filled: the same job should say the same thing on both.
  useEffect(() => {
    if (!ready) return;
    let stale = false;
    const t = setTimeout(async () => {
      const read = (m: Mode) => {
        const s = m === mode ? { file, text } : stash.current[m];
        return s?.file?.pdfBase64 ? pdfToText(s.file.pdfBase64) : (s?.file?.text ?? s?.text ?? "");
      };
      const [r, l] = await Promise.all([read("resume"), read("linkedin")]);
      const c = r.trim().length > 40 && l.trim().length > 40 ? compareProfiles(r, l) : null;
      if (!stale) setCompared(c?.roles ? c : null);
    }, 400);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [ready, mode, text, file]);

  // "Grade for this" on a Find your fit pick: that job becomes the target.
  function gradeFor(p: FitPick) {
    picked.current = true;
    setIndustry(p.industryId);
    setJob(p.job);
    setNiche("");
    setLocation(p.city);
    setPost("");
    setPostDraft("");
    setNote(null);
    setView("grade");
    window.scrollTo({ top: 0 });
  }

  const pill = (label: string, active: boolean, onClick: () => void, mark?: [LucideIcon, string]) => {
    const Icon = mark?.[0];
    return (
      <PlainButton
        key={label}
        type="button"
        aria-pressed={active}
        onClick={onClick}
        size="sm"
        material="tinted"
        iconPosition="start"
        icon={Icon ? <Icon className="size-3.5 shrink-0" style={active ? undefined : { color: mark![1] }} aria-hidden /> : undefined}
        className={active ? "bg-[#2e6be6] text-white" : "bg-white/80 text-foreground"}
      >
        {label}
      </PlainButton>
    );
  };
  const industryJobs = [...jobsFor(industry), UNDECIDED_JOB];
  const jobNiches = nichesFor(industry, job);

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-[100rem] px-4 pb-6 sm:px-6 lg:px-10 lg:pb-0">
        {view === "fit" && (
          <FitFinder
            onPick={gradeFor}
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
          </div>
          <div className="flex flex-col gap-3">
            <HowGraded mode={mode} />
            {/* A separate tool, set apart from the Resume/LinkedIn tabs on purpose. */}
            <GlassButton
              type="button"
              size="lg"
              onClick={() => {
                setView("fit");
                window.scrollTo({ top: 0 });
              }}
              iconPosition="start"
              icon={<Compass className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
              className="w-full justify-start text-sm"
            >
              <span>
                <span className="font-semibold">Find your fit →</span>
              </span>
            </GlassButton>
          </div>
        </header>

        <section className="panel grid gap-6 rounded-3xl p-5 sm:p-7 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
          {/* Left: what's being graded. The paste box stretches to fill the card. */}
          <div className="flex flex-col gap-4 lg:min-h-0">
            <div className="flex items-center gap-3">
              <GlassTabs
                options={[
                  {
                    value: "resume",
                    label: <span className={mode === "resume" ? "text-white" : ""}>Resume</span>,
                    icon: <FileText className={`size-4 ${mode === "resume" ? "text-white" : ""}`} aria-hidden />,
                  },
                  {
                    value: "linkedin",
                    label: <span className={mode === "linkedin" ? "text-white" : ""}>LinkedIn</span>,
                    // eslint-disable-next-line @next/next/no-img-element
                    icon: <img src="/ai/linkedin.svg" alt="" aria-hidden className={`size-4 ${mode === "linkedin" ? "brightness-0 invert" : ""}`} />,
                  },
                ]}
                value={mode}
                onValueChange={switchMode}
                aria-label="Mode"
                size="md"
                highlightClassName="bg-[#2e6be6] text-white"
              />
              {mode === "linkedin" && !touch && (
                <PlainButton type="button" size="sm" material="tinted" onClick={demo.toggle} className="ml-auto bg-white/80 text-foreground">
                  {demo.shown ? "Hide demo" : "Show demo"}
                </PlainButton>
              )}
            </div>

            {/* Phones have no bookmarks bar: only the paste box there. Small windows get the box first. */}
            {mode === "linkedin" && !touch && (
              <div className="order-last lg:order-none">
                <LinkedInImport bookmarkRef={bookmarkRef} onNote={setNote} demo={demo} />
              </div>
            )}

            <div className="flex flex-col gap-2 lg:min-h-0 lg:flex-1">
              <label htmlFor="profile" className="text-sm font-medium">
                {mode === "linkedin" ? (
                  <>
                    <span className={touch ? "" : "lg:hidden"}>Paste it</span>
                    {!touch && <span className="hidden lg:inline">Or paste it</span>}
                  </>
                ) : (
                  COPY[mode].label
                )}
              </label>
              {file ? (
                <div className="flex min-h-12 items-center justify-between rounded-2xl border border-pass/40 bg-pass/5 px-4 text-sm">
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="ml-3 inline-flex size-9 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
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
                  className={`flex flex-col rounded-2xl border transition-colors focus-within:border-[#2e6be6]/60 focus-within:ring-4 focus-within:ring-[#2e6be6]/10 lg:min-h-0 lg:flex-1 ${
                    dragging ? "border-[#2e6be6] bg-white/80" : "border-white/70 bg-white/55"
                  }`}
                >
                  <textarea
                    id="profile"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={touch ? "Paste it." : COPY[mode].placeholder}
                    rows={10}
                    className="w-full resize-y rounded-t-2xl lg:min-h-0 lg:flex-1 lg:resize-none bg-transparent p-4 text-base outline-none placeholder:text-muted-foreground/70 focus-visible:outline-none"
                  />
                  <div className="flex items-center justify-end gap-3 border-t border-white/70 px-4 py-2 text-sm text-muted-foreground">
                    <GlassButton
                      type="button"
                      size="sm"
                      material="tinted"
                      className="bg-white/80 text-foreground"
                      onClick={() => inputRef.current?.click()}
                      iconPosition="start"
                      icon={<FileUp className="size-4" aria-hidden />}
                    >
                      Upload
                    </GlassButton>
                  </div>
                </div>
              )}
              {/* Always here, so Grade again can swap an uploaded file. Cleared so the same name can be picked twice. */}
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md"
                className="hidden"
                onChange={(e) => {
                  onFile(e.target.files?.[0] ?? undefined);
                  e.target.value = "";
                }}
              />
            </div>

          </div>

          {/* Right: the job, the button, and progress */}
          <div className="space-y-5 lg:min-h-0 lg:overflow-y-auto lg:overflow-x-hidden lg:border-l lg:border-white/70 lg:pl-10">
            {note && <p className="rounded-2xl border border-white/70 bg-white/55 px-4 py-3 text-sm">{note}</p>}

            {/* Target: industry, then job, then an optional location. Each step opens the next. */}
            <div className="space-y-4">
              <fieldset className="space-y-2">
                <legend className="flex items-center gap-2 pb-2 text-sm font-medium">
                  Target industry
                  {guessing && (
                    <span className="inline-flex items-center gap-1.5 font-normal" role="status">
                      <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-hidden />
                      <TextShimmer className="text-sm">Reading your profile</TextShimmer>
                    </span>
                  )}
                </legend>
                <div id="target-industry" className={`flex flex-wrap gap-2 transition-opacity ${guessing ? "animate-pulse opacity-50" : ""}`}>
                  {INDUSTRY_PILLS.map((i) =>
                    pill(i.label, industry === i.id, () => pickIndustry(i.id), INDUSTRY_MARK[i.id])
                  )}
                  {pill(UNDECIDED_INDUSTRY, isAnyIndustry(industry), () => pickIndustry(UNDECIDED_INDUSTRY))}
                  <input
                    aria-label="Other industry"
                    value={industryFor(industry) || isAnyIndustry(industry) ? "" : industry}
                    onChange={(e) => pickIndustry(e.target.value)}
                    placeholder="Other industry"
                    maxLength={40}
                    className="min-h-8 min-w-24 max-w-36 flex-1 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10"
                  />
                </div>
              </fieldset>
              {industry.trim() && (
                <fieldset className="space-y-2">
                  <legend className="pb-2 text-sm font-medium">Target job</legend>
                  <div className="flex flex-wrap gap-2">
                    {industryJobs.map((j) => pill(j, job === j, () => pickJob(j)))}
                    <input
                      aria-label="Other job"
                      value={industryJobs.includes(job) ? "" : job}
                      onChange={(e) => pickJob(e.target.value)}
                      placeholder={industryJobs.length > 1 ? "Other job" : "Job"}
                      maxLength={80}
                      className="min-h-8 min-w-24 max-w-36 flex-1 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10"
                    />
                  </div>
                </fieldset>
              )}
              {job.trim().length > 1 && job !== UNDECIDED_JOB && (
                <fieldset className="space-y-2">
                  <legend className="pb-2 text-sm font-medium">
                    Niche <span className="font-normal text-muted-foreground">(optional)</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {jobNiches.map((n) => pill(n, niche === n, () => pickNiche(niche === n ? "" : n)))}
                    <input
                      aria-label="Other niche"
                      value={jobNiches.includes(niche) ? "" : niche}
                      onChange={(e) => pickNiche(e.target.value)}
                      placeholder="Other niche"
                      maxLength={50}
                      className="min-h-8 w-36 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10"
                    />
                  </div>
                </fieldset>
              )}
              {job.trim().length > 1 && (
                <fieldset className="space-y-2">
                  <legend className="pb-2 text-sm font-medium">
                    Location <span className="font-normal text-muted-foreground">(optional)</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {LOCATIONS.map((l) => pill(l, location === l, () => pickLocation(location === l ? "" : l)))}
                    <input
                      aria-label="Other location"
                      value={LOCATIONS.includes(location) ? "" : location}
                      onChange={(e) => pickLocation(e.target.value)}
                      placeholder="Other city"
                      maxLength={60}
                      className="min-h-8 w-32 rounded-2xl border border-white/70 bg-white/55 px-2.5 text-[13px] outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10"
                    />
                  </div>
                </fieldset>
              )}
              {job.trim().length > 1 && (
                <div className="space-y-2">
                  <label htmlFor="job-post" className="block pb-2 text-sm font-medium">
                    Job post <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <textarea
                    id="job-post"
                    value={postDraft}
                    onChange={(e) => {
                      setPostDraft(e.target.value);
                      // A paste or a cleared box counts right away; typing counts on leaving the box.
                      if (!e.target.value || (e.nativeEvent as InputEvent).inputType === "insertFromPaste") setPost(e.target.value);
                    }}
                    onBlur={() => setPost(postDraft)}
                    placeholder="Paste it."
                    rows={3}
                    style={{ outline: "none" }} // the blue ring is its focus mark; the page's outline gets cut off here
                    className="w-full resize-y rounded-2xl border border-white/70 bg-white/55 px-3 py-2 text-base outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10 sm:text-[13px]"
                  />
                </div>
              )}
            </div>

            {mode === "linkedin" && <PhotoInput images={images} screenshot={screenshot} onScreenshot={setScreenshot} />}

            {/* Always in reach: stays at the bottom while the picks above scroll. */}
            <div className="sticky bottom-0 z-10 -mx-2 space-y-3 rounded-2xl bg-white/95 px-2 py-3 backdrop-blur-md">
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <GlassButton
                material="tinted"
                size="lg"
                className="bg-[#2e6be6] text-white"
                disabled={!canGrade}
                onClick={() => call("full")}
              >
                {loading === "full" ? "Grading…" : "Grade it"}
              </GlassButton>
              {loading && (
                <PlainButton
                  type="button"
                  onClick={stop}
                  size="lg"
                  material="tinted"
                  className="bg-white/80 text-foreground"
                  iconPosition="start"
      icon={<Square className="size-3.5 fill-current" aria-hidden />}
                >
                  Stop
                </PlainButton>
              )}
              {!canGrade && !loading && missing.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Missing">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {missing.map((m) => (
                      <motion.li key={m as string} layout exit={{ opacity: 0, scale: 0.8 }} className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
                        {m}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {error && (
              <div role="alert" className="space-y-3 rounded-2xl border border-pen/30 bg-pen/5 px-4 py-3 text-sm text-pen">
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
                      onClick={() => call("full", undefined, errorFix.kind === "noAbout" ? { noAbout: true } : { force: true })}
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
                  className="rounded-2xl border border-white/70 bg-white/55 p-4"
                >
                  <GradingProgress mode={run.mode} focus={run.focus} pdf={run.pdf} done={run.done} retry={run.retry} />
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          </div>
        </section>

        </div>

        <div ref={resultsRef} className="scroll-mt-8 [&:not(:empty)]:pb-24 2xl:-mx-32">
          {grade && (
            <div className="mt-10">
              <p className="mb-3 text-center text-xs text-muted-foreground">Based on your pick: {gradedTarget}.</p>
              <Results grade={grade} target={gradedTarget} retargeting={loading === "target"} previous={previous} compared={compared} profileText={file?.pdfBase64 ? undefined : profileText} onAgain={gradeAgain} />
            </div>
          )}
        </div>
        <footer className="pb-6 pt-10 text-center text-[11px] text-muted-foreground">
          <details className="inline-block">
            <summary className="cursor-pointer list-none hover:text-foreground [&::-webkit-details-marker]:hidden">Sources</summary>
            <ul className="mt-2 space-y-0.5">
              <li>Extern intern profile studies</li>
              <li>U.S. Bureau of Labor Statistics, May 2025</li>
              <li>O*NET 31.0 Database by USDOL/ETA, CC BY 4.0</li>
              <li>Model resumes: {EXEMPLAR_SOURCES.join(", ")}</li>
            </ul>
          </details>
        </footer>
        </div>
      </main>
    </MotionConfig>
  );
}
