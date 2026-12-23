// AI language in an About: the About pass reads the whole section and says how much of it reads as
// AI-written. Single words and buzzwords never count (Ben, 2026-12-23).
// The AI hit: this many points off the grade at 100% AI, scaled by the About's AI %. Under
// AI_FREE_UNDER it costs nothing (Ben, 2026-12-22).
export const AI_HIT_MAX = 3;
export const AI_FREE_UNDER = 30;
export const aiHit = (percent: number) => (percent < AI_FREE_UNDER ? 0 : (AI_HIT_MAX * Math.min(100, percent)) / 100);

// Two faults the About pass names but doesn't mark down enough, so plain math does it:
// whole paragraphs of AI prose cap Humanity, and a line or two of nothing caps Purpose.
export const AI_PROSE = 40;
const EMPTY_WORDS = 8;
type Rated = { score: number; fix: string };
export function aboutFaults(about: { humanity: Rated; purpose: Rated }, text: string, aiPercent: number) {
  const cap = (t: Rated, max: number, fix: string) => {
    if (t.score <= max) return;
    t.score = max;
    t.fix = t.fix || fix;
  };
  if (aiPercent >= AI_PROSE) cap(about.humanity, 100 - aiPercent, "Reads as AI-written. Say it in your own words.");
  if (text.trim().split(/\s+/).length < EMPTY_WORDS) cap(about.purpose, 35, "Say what you do and what you care about.");
}
