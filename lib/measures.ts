// The measurable half of each resume pillar, counted by rules. The AI judges the same
// pillars, and the final pillar score blends the two (MEASURED_SHARE), so the AI's
// run-to-run drift on near-identical resumes is damped by numbers that can't drift.
// Calibrated so a typical resume lands near what the AI gives it: weak duty lists ~15-25,
// an average student ~40-55, a strong one 80+.
import type { Mode } from "./schema";
import { parseResume } from "./resume";
import { resumeBullets } from "./checks";

import { MEASURED_FULL_AT, MEASURED_NONE_AT, MEASURED_SHARE } from "./pillars";
export { MEASURED_SHARE };

export type Measure = { score: number; basis: string };

// The rules only get their full share when they had enough work bullets to count. With 2 or
// fewer (a resume the parser couldn't split, a skills-only paste) the AI grades alone; a
// count over nothing used to drag Signal to ~10.
export function measuredShare(bullets: number, headings: number) {
  if (headings < 2 && bullets < MEASURED_FULL_AT) return 0;
  return MEASURED_SHARE * Math.max(0, Math.min(1, (bullets - MEASURED_NONE_AT) / (MEASURED_FULL_AT - MEASURED_NONE_AT)));
}

const YEAR = /\b(19|20)\d{2}\b/g;
const QUANT = /(\d+(\.\d+)?\s*(%|x\b|\+)|[$£€]\s?\d|\b\d{2,}\b|\b\d+\s*(hours|days|weeks|months|users|clients|customers|accounts|orders|people|interviews|teams|units|vendors|responses|inquiries|calls|meetings|deals|members|events|tables|servers|sources|areas|lines|experts|students)\b)/i;
const BIG = /(\d+(\.\d+)?\s*%|[$£€]\s?\d|\b\d+x\b)/i;
const OWN_VERB =
  /^(led|owned|built|launched|founded|co-founded|cofounded|started|created|designed|drove|ran|managed|directed|headed|delivered|grew|scaled|cut|reduced|increased|raised|closed|sold|negotiated|shipped|developed|automated|executed|established|spearheaded|prioritized|recruited|trained|identified|onboarded|analyzed|modeled)\b/i;
const WEAK = /\b(responsible for|helped|assisted|assisting|participated|involved in|worked on|tasked with|duties included|exposure to|supported|in charge of|familiar with)\b/gi;
const STARTED =
  /\b(founded|co-founded|cofounded|co-founder|cofounder|founder|started|launched|created|initiated|self[- ]taught|side project|cold[- ]?(email|call|outreach)|outbound|sourced|built)\b/gi;
const HONORS = /\b(summa|magna|cum laude|dean'?s list|honors? (program|college|society)|phi beta kappa|scholarship|scholar|award)\b/gi;
const WINS = /\b(1st|first place|winner|won|winning|finalist|champion)\b/gi;
const TECH = /\b(sql|python|r\b|stata|tableau|power bi|alteryx|dcf|lbo|regression|econometrics|machine learning|javascript|typescript|java|c\+\+|excel model|financial model)/gi;

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const count = (re: RegExp, s: string) => (s.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) ?? []).length;
const uniq = (re: RegExp, s: string) => new Set((s.match(new RegExp(re.source, "gi")) ?? []).map((m) => m.toLowerCase())).size;

// The bullets that describe work (lib/resume.ts): Experience, Leadership and Projects only,
// never education stats, coursework or skills. Each distinct bullet once.
function workBullets(text: string) {
  return resumeBullets(text).filter((l) => l.split(/\s+/).length >= 4);
}

export function measureResume(text: string): Record<string, Measure> {
  const bullets = workBullets(text);
  const n = bullets.length || 1;
  const quant = bullets.filter((b) => QUANT.test(b.replace(YEAR, ""))).length;
  const big = bullets.filter((b) => BIG.test(b)).length;
  const own = bullets.filter((b) => OWN_VERB.test(b)).length;
  const weak = count(WEAK, bullets.join("\n"));
  const started = uniq(STARTED, bullets.join("\n"));
  const gpa = Number(text.match(/\bgpa\b[^0-9]{0,15}([0-4]\.\d{1,2})/i)?.[1] ?? NaN);
  const honors = uniq(HONORS, text);
  const wins = Math.min(2, count(WINS, text));
  const tech = uniq(TECH, text);

  const gpaPts = Number.isNaN(gpa) ? 0 : gpa >= 3.85 ? 34 : gpa >= 3.7 ? 30 : gpa >= 3.5 ? 24 : gpa >= 3.3 ? 12 : -5;

  return {
    signal: {
      score: clamp(10 + 60 * (quant / n) + 3 * Math.min(big, 8) - 4 * weak),
      basis: `${quant} of ${bullets.length} bullets show a number, ${big} with % or $`,
    },
    agency: {
      score: clamp(25 + 14 * Math.min(started, 5) + 20 * (own / n) - 3 * weak),
      basis: `${started} kinds of things started or built on his own`,
    },
    ownership: {
      score: clamp(30 + 70 * (own / n) - 8 * weak),
      basis: `${own} of ${bullets.length} bullets open with an ownership verb${weak ? `, ${weak} weak phrases` : ""}`,
    },
    intelligence: {
      score: clamp(20 + gpaPts + 5 * Math.min(honors, 3) + 7 * wins + 2 * Math.min(tech, 5)),
      basis: [Number.isNaN(gpa) ? "no GPA" : `GPA ${gpa}`, `${honors} honors`, `${wins} wins`, `${tech} technical skills`].join(", "),
    },
  };
}

// Presentation is measured by the rule checks already (length, sections, space, bullets),
// so its measured half is the check score.
export function measuredPillars(text: string, mode: Mode, checkScore: number | null): { pillars: Record<string, Measure>; share: number } | null {
  if (mode !== "resume" || text.trim().length < 200) return null;
  const share = measuredShare(workBullets(text).length, parseResume(text).headings);
  if (!share) return null;
  const m = measureResume(text);
  if (checkScore !== null) m.presentation = { score: checkScore, basis: "rule checks: structure, length, space, bullets" };
  return { pillars: m, share };
}
