// Round shares to whole numbers that still add up to the rounded total
// (largest remainder): floor each, then give the leftover points to the
// biggest fractional parts. Ties go to the earlier item.
export function roundToTotal(values: number[], total = Math.round(values.reduce((s, v) => s + v, 0))): number[] {
  const floors = values.map(Math.floor);
  let left = total - floors.reduce((s, v) => s + v, 0);
  const order = values
    .map((v, i) => ({ i, rem: v - Math.floor(v) }))
    .sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}
