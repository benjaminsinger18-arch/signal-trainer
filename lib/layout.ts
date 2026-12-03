// How well a resume PDF uses the page. Only a PDF keeps layout, so pasted text and
// .docx files skip this. PDF units are points: 72 to the inch, origin bottom-left.

export type Box = { x: number; y: number; width: number; height: number; str: string };
export type PageInfo = { width: number; height: number; items: Box[] };

export type Layout = {
  fill: number; // share of the last page's height between the top and bottom text, 0-1
  bottomIn: number; // empty space under the last line of the last page, inches
  marginIn: { left: number; right: number; top: number };
  gaps: number; // blank stretches between lines over ~3 line heights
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

  const lastTop = top(last);
  const lastBottom = bottom(last);
  return {
    fill: Math.max(0, Math.min(1, (lastTop - lastBottom) / last.height)),
    bottomIn: lastBottom / IN,
    marginIn: { left: left / IN, right: (first.width - right) / IN, top: (first.height - top(first)) / IN },
    gaps,
  };
}
