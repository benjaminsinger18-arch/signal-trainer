// Overall rank in signal language, one band per 10 points (index = tens digit; 100 joins 90-99).
// Bands line up with the letters: 90s = A, 80s = B, 70s = C, 60s = D, then F, G, H, I, J, K.
// Placeholder quips: final text drops in here.
export const QUIP_BANDS: { rank: string; quip: string }[] = [
  { rank: "No service", quip: "Might as well be on Mars" }, // 0-9
  { rank: "Dead zone", quip: "Nothing's getting through" }, // 10-19
  { rank: "Roaming", quip: "You're not camping" }, // 20-29
  { rank: "One bar", quip: "Hold your phone up higher" }, // 30-39
  { rank: "Spotty", quip: "Cutting in and out" }, // 40-49
  { rank: "Weak signal", quip: "Loading..." }, // 50-59
  { rank: "Two bars", quip: "Texts go through" }, // 60-69
  { rank: "Steady", quip: "Good enough to stream" }, // 70-79
  { rank: "Getting strong", quip: "Almost full bars" }, // 80-89
  { rank: "High signal", quip: "Full bars" }, // 90-100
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
