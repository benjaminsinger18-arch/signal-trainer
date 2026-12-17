// Share image of a grade. Drawn in the browser. Letter, score, target role,
// five pillar ticks, and the site name. Never the profile, name, headline, or rewrites.

export type GradeCardPillar = { key: string; name: string; score: number };

export type GradeCardInput = {
  letter: string;
  score: number;
  target: string;
  pillars: GradeCardPillar[];
};

// Same pillar inks as app/globals.css and the same ten score stops as score-gauge.
const INK: Record<string, string> = {
  signal: "#2e6be6",
  findability: "#2e6be6",
  agency: "#00927e",
  hook: "#00927e",
  ownership: "#7a4fe0",
  proof: "#7a4fe0",
  intelligence: "#c77a0a",
  credibility: "#c77a0a",
  presentation: "#d6407f",
  story: "#d6407f",
};

const STOPLIGHT = [
  "#b91c1c", "#dc2626", "#ef4444", "#ea580c", "#f59e0b",
  "#eab308", "#a3b20a", "#65a30d", "#22a34a", "#15803d",
] as const;

const PEN = "#d92d20";
const INK_NAVY = "#101828";
const GRAPHITE = "#475467";
const PAPER = "#ffffff";
const DESK = "#f2f4f7";
const HAIRLINE = "#e4e7ec";
const SITE = "Signal Trainer";

const SCALE = 2;
const W = 780;

function scoreInk(score: number) {
  return STOPLIGHT[Math.max(0, Math.min(9, Math.floor(score / 10)))];
}

function shownScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function gradeCardFilename(score: number) {
  return `signal-trainer-${shownScore(score)}.png`;
}

function firstFamily(stack: string) {
  return stack.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? "";
}

function face(stack: string, generic: string) {
  const name = firstFamily(stack);
  return name ? `"${name}", ${generic}` : generic;
}

async function fonts() {
  const css = getComputedStyle(document.documentElement);
  const handStack = css.getPropertyValue("--font-caveat").trim() || "Caveat";
  const sansStack = css.getPropertyValue("--font-geist").trim() || "Schibsted Grotesk";
  const hand = face(handStack, "cursive");
  const sans = face(sansStack, "sans-serif");
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load(`700 96px ${hand}`),
    document.fonts.load(`700 28px ${sans}`),
    document.fonts.load(`600 16px ${sans}`),
    document.fonts.load(`500 13px ${sans}`),
  ]);
  return { hand, sans };
}

function traceRound(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function ellipsis(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, maxLines: number) {
  const words = text.split(" ").filter(Boolean);
  const lines: string[] = [];
  let i = 0;
  while (i < words.length && lines.length < maxLines) {
    let line = words[i++] ?? "";
    while (i < words.length) {
      const next = `${line} ${words[i]}`;
      if (ctx.measureText(next).width > max) break;
      line = next;
      i++;
    }
    if (lines.length === maxLines - 1 && i < words.length) {
      line = ellipsis(ctx, `${line} ${words.slice(i).join(" ")}`, max);
      i = words.length;
    } else if (ctx.measureText(line).width > max) {
      line = ellipsis(ctx, line, max);
    }
    lines.push(line);
  }
  return lines;
}

// Pen tick on the pillar bar, one per pillar, tilted so the five don't match.
function drawTick(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(-0.8, 0, 0.6, -11);
  ctx.stroke();
  ctx.restore();
}

function penCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 200, size / 200);
  ctx.beginPath();
  ctx.moveTo(100, 18);
  ctx.bezierCurveTo(150, 14, 186, 52, 182, 102);
  ctx.bezierCurveTo(178, 152, 140, 186, 94, 182);
  ctx.bezierCurveTo(46, 178, 14, 142, 18, 96);
  ctx.bezierCurveTo(22, 54, 58, 22, 112, 24);
  ctx.strokeStyle = PEN;
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paperGrain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  const rand = mulberry32(seed);
  ctx.save();
  traceRound(ctx, x, y, w, h, 26);
  ctx.clip();
  for (let i = 0; i < 1400; i++) {
    const px = x + rand() * w;
    const py = y + rand() * h;
    ctx.globalAlpha = 0.025 + rand() * 0.04;
    ctx.fillStyle = rand() > 0.5 ? INK_NAVY : "#ffffff";
    ctx.fillRect(px, py, 1.2, 1.2);
  }
  ctx.restore();
}

export async function gradeCardPng(input: GradeCardInput): Promise<Blob> {
  const { hand, sans } = await fonts();
  const letter = (input.letter || "").trim() || "–";
  const score = shownScore(input.score);
  const target = input.target.replace(/\s+/g, " ").trim();
  const pillars = input.pillars.slice(0, 5).map((p) => ({
    name: p.name,
    score: shownScore(p.score),
    color: INK[p.key] ?? INK_NAVY,
  }));

  const scratch = document.createElement("canvas").getContext("2d");
  if (!scratch) throw new Error("canvas");

  const desk = 32;
  const cardX = desk;
  const cardW = W - desk * 2;
  const marginX = cardX + 52;
  const left = marginX + 28;
  const right = cardX + cardW - 40;
  const innerW = right - left;

  scratch.font = `700 28px ${sans}`;
  const targetLines = target ? wrap(scratch, target, innerW, 3) : [];

  const gradeBlock = 176;
  const targetBlock = targetLines.length ? 26 + targetLines.length * 36 + 8 : 0;
  const rowH = 54;
  const pillarBlock = pillars.length * rowH;
  // Top pad + grade + target + pillar rows + gap, rule, site name, bottom pad.
  const cardH = 44 + gradeBlock + targetBlock + pillarBlock + 72;
  const H = cardH + desk * 2;

  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = "middle";

  ctx.fillStyle = DESK;
  ctx.fillRect(0, 0, W, H);

  const cardY = desk;
  ctx.save();
  ctx.shadowColor = "rgba(16, 24, 40, 0.07)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  traceRound(ctx, cardX, cardY, cardW, cardH, 26);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  const seed = mulberry32(
    [...`${letter}|${score}|${target}|${pillars.map((p) => p.score).join(",")}`].reduce(
      (h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619),
      2166136261,
    ),
  )();
  paperGrain(ctx, cardX, cardY, cardW, cardH, Math.floor(seed * 1e9));

  traceRound(ctx, cardX, cardY, cardW, cardH, 26);
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(marginX, cardY + 28);
  ctx.lineTo(marginX, cardY + cardH - 28);
  ctx.strokeStyle = PEN;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.globalAlpha = 1;

  const circleSize = 150;
  const circleCx = left + circleSize / 2;
  const circleCy = cardY + 44 + gradeBlock / 2;
  penCircle(ctx, circleCx, circleCy, circleSize);

  let letterSize = letter.length > 2 ? 68 : letter.length > 1 ? 78 : 92;
  ctx.fillStyle = PEN;
  ctx.textAlign = "center";
  while (letterSize > 40) {
    ctx.font = `700 ${letterSize}px ${hand}`;
    if (ctx.measureText(letter).width <= circleSize * 0.62) break;
    letterSize -= 2;
  }
  ctx.save();
  ctx.translate(circleCx, circleCy + 4);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.fillText(letter, 0, 0);
  ctx.restore();

  const scoreText = String(score);
  const suffixGap = 16;
  let scoreSize = 108;
  let scoreW = 0;
  let suffixW = 0;
  let scoreLeft = right;
  const circleRight = circleCx + circleSize / 2;
  while (scoreSize > 68) {
    ctx.font = `700 ${scoreSize}px ${hand}`;
    const m = ctx.measureText(scoreText);
    scoreW = Math.ceil(Math.max(m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0)));
    ctx.font = `500 18px ${sans}`;
    suffixW = Math.ceil(ctx.measureText("/100").width);
    scoreLeft = right - suffixW - suffixGap - scoreW;
    if (scoreLeft >= circleRight + 20) break;
    scoreSize -= 4;
  }
  ctx.font = `700 ${scoreSize}px ${hand}`;
  ctx.fillStyle = PEN;
  ctx.textAlign = "left";
  ctx.fillText(scoreText, scoreLeft, circleCy + 6);
  ctx.font = `500 18px ${sans}`;
  ctx.fillStyle = GRAPHITE;
  ctx.fillText("/100", scoreLeft + scoreW + suffixGap, circleCy + 32);

  let y = cardY + 44 + gradeBlock;
  if (targetLines.length) {
    ctx.textAlign = "left";
    ctx.fillStyle = GRAPHITE;
    ctx.font = `500 13px ${sans}`;
    ctx.fillText("Target", left, y + 8);
    y += 26;
    ctx.fillStyle = INK_NAVY;
    ctx.font = `700 28px ${sans}`;
    for (const line of targetLines) {
      ctx.fillText(line, left, y + 14);
      y += 36;
    }
    y += 8;
  }

  pillars.forEach((p, i) => {
    const rowY = y + i * rowH;
    const mid = rowY + 12;
    const scoreLabel = String(p.score);
    ctx.font = `700 16px ${sans}`;
    ctx.textAlign = "right";
    ctx.fillStyle = scoreInk(p.score);
    ctx.fillText(scoreLabel, right, mid);
    const scoreW = ctx.measureText(scoreLabel).width;

    const nameMax = right - scoreW - 16 - left;
    ctx.font = `600 16px ${sans}`;
    ctx.textAlign = "left";
    ctx.fillStyle = INK_NAVY;
    ctx.fillText(ellipsis(ctx, p.name, nameMax), left, mid);

    const barX = left;
    const barW = right - left;
    const barY = rowY + 32;
    const barH = 5;
    traceRound(ctx, barX, barY, barW, barH, 2.5);
    ctx.fillStyle = HAIRLINE;
    ctx.fill();
    const fillW = (barW * p.score) / 100;
    if (fillW > 0) {
      ctx.save();
      traceRound(ctx, barX, barY, barW, barH, 2.5);
      ctx.clip();
      ctx.fillStyle = p.color;
      ctx.fillRect(barX, barY, fillW, barH);
      ctx.restore();
    }
    drawTick(ctx, barX + Math.max(2, Math.min(barW - 2, fillW)), barY + barH / 2, p.color, -0.2 + (i % 3) * 0.07);
  });

  y += pillarBlock + 16;
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(right, y);
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `600 15px ${sans}`;
  ctx.fillStyle = GRAPHITE;
  ctx.textAlign = "left";
  ctx.fillText(SITE, left, y + 28);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png");
  });
  return blob;
}
