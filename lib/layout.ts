// How well a resume PDF uses the page. Only a PDF keeps layout, so pasted text and
// .docx files skip this. PDF units are points: 72 to the inch, origin bottom-left.

export type Box = { x: number; y: number; width: number; height: number; str: string };
export type PageInfo = { width: number; height: number; items: Box[] };

export type Layout = {
  fill: number; // share of the last page's height between the top and bottom text, 0-1
  bottomIn: number; // empty space under the last line of the last page, inches
  marginIn: { left: number; right: number; top: number };
  gaps: number; // blank stretches between lines over ~3 line heights
  columns: 1 | 2; // 2 when a second column of text runs down the middle of a page
};

const IN = 72;

export function measureLayout(pages: PageInfo[]): Layout | null {
  const withText = pages.map((p) => ({ ...p, items: p.items.filter((i) => i.str.trim() && i.height > 0) })).filter((p) => p.items.length);
  if (!withText.length) return null;

  const first = withText[0];
  const last = withText[withText.length - 1];
  const top = (p: PageInfo) => Math.max(...p.items.map((i) => i.y + i.height));
  const bottom = (p: PageInfo) => Math.min(...p.items.map((i) => i.y));

  const left = Math.min(...withText.flatMap((p) => p.items.map((i) => i.x)));
  const right = Math.max(...withText.flatMap((p) => p.items.map((i) => i.x + i.width)));

  // Lines = distinct baselines. A gap is a jump bigger than ~3 normal line steps.
  let gaps = 0;
  for (const p of withText) {
    const ys = [...new Set(p.items.map((i) => Math.round(i.y)))].sort((a, b) => b - a);
    const steps = ys.slice(1).map((y, k) => ys[k] - y).filter((d) => d > 0);
    if (steps.length < 4) continue;
    const median = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)];
    gaps += steps.filter((d) => d > median * 3).length;
  }

  // Two columns: many lines whose text starts at the same spot in the middle of the page
  // (30-70% across), with real text there, not dates or a tabbed city.
  let columns: 1 | 2 = 1;
  const span = right - left;
  for (const p of withText) {
    // Some PDFs store each word on its own: join words on a line into runs, splitting only
    // at a real gap (over 12 points), so a column has to start after white space.
    const runs: Box[] = [];
    const lines = new Map<number, Box[]>();
    for (const i of p.items) lines.set(Math.round(i.y), [...(lines.get(Math.round(i.y)) ?? []), i]);
    for (const row of lines.values()) {
      const sorted = [...row].sort((a, b) => a.x - b.x);
      const out: Box[] = [];
      for (const i of sorted) {
        const prev = out[out.length - 1];
        if (prev && i.x - (prev.x + prev.width) <= 12) out[out.length - 1] = { ...prev, width: i.x + i.width - prev.x, str: `${prev.str} ${i.str}` };
        else out.push({ ...i });
      }
      runs.push(...out);
    }
    const mid = runs.filter((i) => i.x > left + span * 0.3 && i.x < left + span * 0.7 && i.str.trim().length >= 3);
    const byX = new Map<number, Box[]>();
    for (const i of mid) {
      const k = Math.round(i.x / 4);
      byX.set(k, [...(byX.get(k) ?? []), i]);
    }
    for (const [k, items] of byX) {
      const near = [...items, ...(byX.get(k + 1) ?? [])];
      const lines = new Set(near.map((i) => Math.round(i.y))).size;
      const words = near.reduce((a, i) => a + i.str.trim().split(/\s+/).length, 0) / near.length;
      // Sentences (bullets) on 12+ lines, or anything on 20+. A tabbed city or date column has neither.
      if ((lines >= 12 && words >= 4) || lines >= 20) columns = 2;
    }
  }

  const lastTop = top(last);
  const lastBottom = bottom(last);
  return {
    fill: Math.max(0, Math.min(1, (lastTop - lastBottom) / last.height)),
    bottomIn: lastBottom / IN,
    marginIn: { left: left / IN, right: (first.width - right) / IN, top: (first.height - top(first)) / IN },
    gaps,
    columns,
  };
}
