// Past grades, kept in this browser only, so a regrade can show what moved.
import type { Grade, Mode } from "./schema";
import { PILLARS, pillarOf } from "./pillars";

export type HistoryEntry = {
  at: string;
  target: string;
  score: number;
  pillars: Record<string, number>;
  craft?: number;
  checks: Record<string, "good" | "ok" | "bad">;
};

const key = (mode: Mode) => `sc-history-${mode}`;

export function lastGrade(mode: Mode): HistoryEntry | null {
  try {
    const list = JSON.parse(localStorage.getItem(key(mode)) ?? "[]") as HistoryEntry[];
    return list[list.length - 1] ?? null;
  } catch {
    return null;
  }
}

export function saveGrade(mode: Mode, g: Grade, target: string) {
  try {
    const list = JSON.parse(localStorage.getItem(key(mode)) ?? "[]") as HistoryEntry[];
    list.push({
      at: new Date().toISOString(),
      target,
      score: g.overall.score,
      pillars: Object.fromEntries(PILLARS[mode].map((p) => [p.key, pillarOf(g, p.key).score])),
      craft: g.craft?.score,
      checks: Object.fromEntries((g.craft?.checks ?? []).map((c) => [c.label, c.status])),
    });
    localStorage.setItem(key(mode), JSON.stringify(list.slice(-10)));
  } catch {}
}

// Same profile + same target = same grade. The AI half of a grade drifts run to run,
// so an unchanged profile gets its last grade back instead of a new roll.
const cacheKey = (mode: Mode) => `sc-cache-${mode}`;

export async function profileKey(parts: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(parts));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function cachedGrade(mode: Mode, k: string): Grade | null {
  try {
    const list = JSON.parse(localStorage.getItem(cacheKey(mode)) ?? "[]") as { k: string; g: Grade }[];
    return list.find((e) => e.k === k)?.g ?? null;
  } catch {
    return null;
  }
}

export function cacheGrade(mode: Mode, k: string, g: Grade) {
  try {
    const list = (JSON.parse(localStorage.getItem(cacheKey(mode)) ?? "[]") as { k: string; g: Grade }[]).filter((e) => e.k !== k);
    list.push({ k, g });
    localStorage.setItem(cacheKey(mode), JSON.stringify(list.slice(-5)));
  } catch {}
}
