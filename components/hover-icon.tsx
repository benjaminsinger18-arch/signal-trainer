// Icons that act out what they are when hovered: the flag waves, the rocket takes off, the
// scissors snip. One short move per hover; the keyframes are in app/globals.css (hi-*).
// Reduced motion turns them off.

import {
  BadgeCheck, BookOpen, Brain, Crosshair, Eye, Flag, IdCard, KeyRound, LayoutList, LayoutTemplate, Lightbulb, ListChecks, Magnet, PenLine, Rocket, Scissors, Search, ShieldCheck, Sparkles, Target, TrendingUp, Trophy, Zap,
  type LucideIcon,
} from "lucide-react";

const MOVE = new Map<LucideIcon, string>([
  [Flag, "flag"],
  [Search, "search"],
  [Eye, "eye"],
  [Lightbulb, "bulb"],
  [ListChecks, "checks"],
  [PenLine, "pen"],
  [Rocket, "rocket"],
  [Scissors, "snip"],
  [LayoutList, "list"],
  [Trophy, "trophy"],
  [IdCard, "card"],
  [Target, "target"],
  [Crosshair, "cross"],
  [Sparkles, "sparkle"],
  [TrendingUp, "trend"],
  [Zap, "zap"],
  [KeyRound, "key"],
  [Brain, "brain"],
  [LayoutTemplate, "target"],
  [Magnet, "magnet"],
  [BadgeCheck, "badge"],
  [ShieldCheck, "shield"],
  [BookOpen, "book"],
]);

// `className` styles the hover area (e.g. a tinted box); the icon inside moves.
export function HoverIcon({
  icon: Icon, className = "", iconClassName, style, strokeWidth,
}: { icon: LucideIcon; className?: string; iconClassName?: string; style?: React.CSSProperties; strokeWidth?: number }) {
  return (
    <span className={`hover-icon ${className}`} aria-hidden>
      <span className={`hi-${MOVE.get(Icon) ?? "wiggle"}`}>
        <Icon className={iconClassName} style={style} strokeWidth={strokeWidth} />
      </span>
    </span>
  );
}
