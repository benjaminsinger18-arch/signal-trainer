// One ink and one mark per pillar, used everywhere the pillar shows up:
// the score bars, the "Why" rows, the "Raises …" tags and the progress line.
import {
  BadgeCheck, BookOpen, Brain, KeyRound, LayoutTemplate, Magnet, Search, ShieldCheck, TrendingUp, Zap, type LucideIcon,
} from "lucide-react";

export type Ink = { color: string; icon: LucideIcon };

export const INK: Record<string, Ink> = {
  signal: { color: "var(--ink-blue)", icon: TrendingUp },
  agency: { color: "var(--ink-violet)", icon: Zap },
  ownership: { color: "var(--ink-teal)", icon: KeyRound },
  intelligence: { color: "var(--ink-amber)", icon: Brain },
  presentation: { color: "var(--ink-pink)", icon: LayoutTemplate },
  findability: { color: "var(--ink-blue)", icon: Search },
  hook: { color: "var(--ink-violet)", icon: Magnet },
  proof: { color: "var(--ink-teal)", icon: BadgeCheck },
  credibility: { color: "var(--ink-amber)", icon: ShieldCheck },
  story: { color: "var(--ink-pink)", icon: BookOpen },
};

export const inkOf = (key: string): Ink => INK[key] ?? { color: "var(--foreground)", icon: TrendingUp };
