// Past grades, kept in this browser only, so a regrade can show what moved.
import type { Grade, Mode } from "./schema";
import { parseLinkedIn, profileOnly } from "./linkedin";
import { PILLARS, pillarOf } from "./pillars";

export type HistoryEntry = {
  at: string;
  target: string;
  score: number;
  raw?: number; // before the fit scaling
  pillars: Record<string, number>;
  craft?: number;
  checks: Record<string, "good" | "ok" | "bad">;
  profile?: string; // who was graded; same target for two people stays apart
};

const key = (mode: Mode) => `sc-history-${mode}`;

function read(mode: Mode): HistoryEntry[] {
  try {
    const list = JSON.parse(localStorage.getItem(key(mode)) ?? "[]") as unknown;
    return Array.isArray(list) ? (list as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

// Last grade against the same target: a different target is a different test.
// With a profile, it's the last grade for that person, same rules as gradesFor.
export function lastGrade(mode: Mode, target: string, profile = ""): HistoryEntry | null {
  return gradesFor(mode, target, profile).pop() ?? null;
}

// LinkedIn: the /in/ slug, which stays put when the profile is edited.
// Resume: the first short line (the name), or the file name when the resume is a PDF.
export function profileStamp(mode: Mode, text?: string, fileName?: string): string {
  if (mode === "linkedin") {
    const slug = (text ?? "").replace(/-\s*\n\s*/g, "-").match(/linkedin\.com\/in\/([A-Za-z0-9_%-]+)/i)?.[1];
    return slug ? slug.toLowerCase() : "";
  }
  const line = (text ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .find((s) => s.length >= 2 && s.length <= 80);
  if (line) return line.toLowerCase().replace(/\s+/g, " ");
  return fileName ? fileName.toLowerCase().replace(/\.[a-z0-9]+$/, "") : "";
}

// This profile against this target, oldest first. Unstamped grades (saved before
// profiles were recorded) count, until a different person has this same target.
export function gradesFor(mode: Mode, target: string, profile = ""): HistoryEntry[] {
  const list = read(mode).filter((e) => e?.target === target && typeof e.at === "string" && typeof e.score === "number");
  if (!profile) return list;
  if (list.some((e) => e.profile && e.profile !== profile)) return list.filter((e) => e.profile === profile);
  return list.filter((e) => !e.profile || e.profile === profile);
}

export function saveGrade(mode: Mode, g: Grade, target: string, profile?: string) {
  try {
    const list = read(mode);
    // Grades from before profiles were stored belong to whoever grades this target next,
    // until a second person shows up.
    if (profile && !list.some((e) => e?.target === target && e.profile && e.profile !== profile)) {
      for (const e of list) if (e?.target === target && !e.profile) e.profile = profile;
    }
    list.push({
      at: new Date().toISOString(),
      target,
      score: g.overall.score,
      raw: g.overall.raw,
      pillars: Object.fromEntries(PILLARS[mode].map((p) => [p.key, pillarOf(g, p.key).score])),
      craft: g.craft?.score,
      checks: Object.fromEntries((g.craft?.checks ?? []).map((c) => [c.label, c.status])),
      ...(profile ? { profile } : {}),
    });
    localStorage.setItem(key(mode), JSON.stringify(list.slice(-10)));
  } catch {}
}

// Same profile + same target = same grade. The AI half of a grade drifts run to run,
// so an unchanged profile gets its last grade back instead of a new roll.
// A saved grade belongs to the grader that made it (next.config.ts hashes the grading code):
// a change to how grading works grades again, a UI-only deploy keeps the saved grade. Same profile + same target + same grader = same grade.
const GRADER = process.env.NEXT_PUBLIC_GRADER ?? "dev";
const cacheKey = (mode: Mode) => `sc-cache-${GRADER}-${mode}`;

export async function profileKey(parts: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(parts));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function cachedGrade<G = Grade>(mode: Mode, k: string): G | null {
  try {
    const list = JSON.parse(localStorage.getItem(cacheKey(mode)) ?? "[]") as { k: string; g: G }[];
    return list.find((e) => e.k === k)?.g ?? null;
  } catch {
    return null;
  }
}

export function cacheGrade<G = Grade>(mode: Mode, k: string, g: G) {
  try {
    const list = (JSON.parse(localStorage.getItem(cacheKey(mode)) ?? "[]") as { k: string; g: G }[]).filter((e) => e.k !== k);
    list.push({ k, g });
    // Drop grades saved by older graders.
    Object.keys(localStorage)
      .filter((x) => x.startsWith("sc-cache-") && x.endsWith(`-${mode}`) && x !== cacheKey(mode))
      .forEach((x) => localStorage.removeItem(x));
    // Room for many targets per profile, so flipping back to one never re-rolls it.
    localStorage.setItem(cacheKey(mode), JSON.stringify(list.slice(-40)));
  } catch {}
}

// What a grade depends on. LinkedIn: only the parts he wrote, so post ages,
// sidebars and image links don't count as a change.
export function contentOf(mode: Mode, text?: string, pdfBase64?: string): unknown {
  if (pdfBase64) return pdfBase64;
  if (mode === "linkedin" && text) return { ...parseLinkedIn(profileOnly(text)), activity: "" };
  return (text ?? "").replace(/\s+/g, " ").trim();
}

type Target = { industry: string; job: string; niche?: string; location?: string };
// Guesses belong to the grader that made them too: an old guess (e.g. from before the guess
// weighed recent roles) must not outlive a fix. Older guess stores are dropped on first read.
const targetKey = `sc-target-${GRADER}`;
export function cachedTarget(k: string): Target | null {
  try {
    Object.keys(localStorage)
      .filter((x) => (x === "sc-target" || x.startsWith("sc-target-")) && x !== targetKey)
      .forEach((x) => localStorage.removeItem(x));
    return (JSON.parse(localStorage.getItem(targetKey) ?? "{}") as Record<string, Target>)[k] ?? null;
  } catch {
    return null;
  }
}
export function cacheTarget(k: string, t: Target) {
  try {
    const all = JSON.parse(localStorage.getItem(targetKey) ?? "{}") as Record<string, Target>;
    all[k] = t;
    localStorage.setItem(targetKey, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-10))));
  } catch {}
}
