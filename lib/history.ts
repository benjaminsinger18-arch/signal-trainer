// Past grades, kept in this browser only, so a regrade can show what moved.
import type { Grade, Mode } from "./schema";
import { PILLARS, pillarOf } from "./pillars";

export type HistoryEntry = {
  at: string;
  target: string;
  score: number;
  pillars: Record<string, number>;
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
  if (g.isBen) return; // the benchmark doesn't need tracking
  try {
    const list = JSON.parse(localStorage.getItem(key(mode)) ?? "[]") as HistoryEntry[];
    list.push({
      at: new Date().toISOString(),
      target,
      score: g.overall.score,
      pillars: Object.fromEntries(PILLARS[mode].map((p) => [p.key, pillarOf(g, p.key).score])),
      checks: Object.fromEntries((g.craft?.checks ?? []).map((c) => [c.label, c.status])),
    });
    localStorage.setItem(key(mode), JSON.stringify(list.slice(-10)));
  } catch {}
}
