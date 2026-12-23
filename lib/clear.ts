import { aiHit } from "./ai-language";
import { ABOUT_TRAITS } from "./pillars";
import type { Grade, LinkedInGrade } from "./schema";

// "No changes needed" only shows when nothing else in the grade asks for a change to that text.
// The parts are written by separate passes, so one can clear a line that another one flags.
const flagged = (g: Grade, label: string, text: string) => {
  const flat = (s?: string) => (s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const mine = flat(text);
  const touches = (s?: string) => Boolean(flat(s)) && (mine.includes(flat(s)) || flat(s).includes(mine));
  return (
    Boolean(g.craft?.checks.some((c) => !c.info && c.status !== "good" && c.label.toLowerCase().startsWith(label))) ||
    [...(g.startHere ?? []), ...g.rewrites].some((x) => touches(x.before)) ||
    g.cut.some((x) => touches(x.text))
  );
};

export const headlineClear = (g: LinkedInGrade) => g.headline.keep && !flagged(g, "headline", g.headline.current);

export const aboutClear = (g: LinkedInGrade) =>
  g.aboutOpening.keep &&
  !ABOUT_TRAITS.some((t) => g.about?.[t.key].fix) &&
  !aiHit(g.aiPercent ?? 0) &&
  !flagged(g, "about", g.aboutOpening.current);

export const skillsClear = (g: { craft?: Grade["craft"] }) => !g.craft?.checks.some((c) => c.label === "Skills" && c.status !== "good");
