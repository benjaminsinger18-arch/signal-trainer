// Overall rank in signal language, one band per 10 points (index = tens digit; 100 joins 90-99).
// Bands line up with the letters: 90s = A, 80s = B, 70s = C, 60s = D, then F, G, H, I, J, K.
export const QUIP_BANDS: { rank: string; quip: string }[] = [
  { rank: "No service", quip: "Might as well be on Mars." }, // 0-9
  { rank: "Dial-up", quip: "Hear that screech? Recruiters do too." }, // 10-19
  { rank: "Searching", quip: "You're not camping. No excuse." }, // 20-29
  { rank: "SOS only", quip: "Good enough to call for help." }, // 30-39
  { rank: "One bar", quip: "Texts go through. Eventually." }, // 40-49
  { rank: "Buffering", quip: "Spinning wheel. Nobody waits for that." }, // 50-59
  { rank: "Two bars", quip: "Works if you stand by the window." }, // 60-69
  { rank: "Steady 4G", quip: "Loads fine. Nobody's impressed yet." }, // 70-79
  { rank: "Getting strong", quip: "One more bar and you're streaming." }, // 80-89
  { rank: "High signal", quip: "Full bars, even in the elevator." }, // 90-100
];

function band(score: number) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  return QUIP_BANDS[Math.min(9, Math.floor(s / 10))];
}

export function quipFor(score: number): string {
  return band(score).quip;
}

export function rankFor(score: number): string {
  return band(score).rank;
}
