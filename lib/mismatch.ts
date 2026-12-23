// Resume vs LinkedIn: the same job with different dates, title or numbers. Runs in the browser
// on the two texts, with no model call. Quiet on purpose: a fact one of them simply leaves out
// is not a mismatch, only two different values for the same thing.
import { parseLinkedIn, profileOnly } from "./linkedin";
import { RANGE, dates } from "./recency";
import { parseResume } from "./resume";

export type Mismatch = { role: string; field: "Dates" | "Title" | "Number"; resume: string; linkedin: string };
export type Compared = { roles: number; rows: Mismatch[] };

type Role = { org: string; title: string; head: string; range: string; body: string[] };

const GLYPH = /^\s*[•●▪◦■\-–*·➢►]\s*/;
const TYPE = /\s+·\s+(full-time|part-time|internship|contract|freelance|self-employed|seasonal|apprenticeship|temporary|permanent).*$/i;
const FILLER = new Set("the and of for in at a an to with inc llc ltd corp co company group gmbh by from on or as my our their his her this that was were is are".split(" "));
// Words any job title can hold: they never prove it's the same employer.
const TITLE = new Set("intern internship analyst associate consultant manager director engineer specialist representative executive coordinator officer vp vice president head lead leader founder cofounder partner assistant senior junior team member research financial finance operations marketing sales data product software business development student treasurer".split(" "));
const RANK = ["senior", "lead", "manager", "director", "head", "president", "founder", "cofounder", "chief", "principal", "partner", "intern"];

const tokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bco-?\s?founder/g, "cofounder")
    .replace(/\bsr\b\.?/g, "senior")
    .replace(/\bjr\b\.?/g, "junior")
    .replace(/\bvp\b/g, "vice president")
    .replace(/\bmgr\b\.?/g, "manager")
    .replace(/[’']s\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !FILLER.has(w));
const stem = (w: string) => w.slice(0, 5);
const share = (a: string[], b: string[]) => {
  const has = new Set(b.map(stem));
  return a.length ? a.filter((w) => has.has(stem(w))).length / a.length : 0;
};

function linkedinRoles(text: string): Role[] {
  const lines = parseLinkedIn(profileOnly(text)).experience.split("\n").map((l) => l.trim()).filter(Boolean);
  const at = lines.flatMap((l, i) => (RANGE.test(l) && l.split(/\s+/).length <= 14 && !GLYPH.test(l) ? [i] : []));
  return at.map((i, n) => {
    const stop = n ? at[n - 1] : -1;
    const head: string[] = [];
    for (let j = i - 1; j > stop && head.length < 2; j--) {
      if (GLYPH.test(lines[j]) || lines[j].split(/\s+/).length > 12 || /[.;]$/.test(lines[j])) break;
      head.unshift(lines[j]);
    }
    // The page puts the title first and "Company · Full-time" under it. LinkedIn's PDF does it the other way round.
    const typed = head.findIndex((l) => TYPE.test(l));
    const org = typed >= 0 ? typed : head.length > 1 && !tokens(head[1]).some((w) => TITLE.has(w)) ? 1 : 0;
    const next = n + 1 < at.length ? at[n + 1] - 2 : lines.length;
    return {
      org: (head[org] ?? "").replace(TYPE, ""),
      title: head[org ? 0 : 1] ?? "",
      head: head.join(" "),
      range: lines[i].match(RANGE)![0],
      body: lines.slice(i + 1, Math.max(i + 1, next)),
    };
  });
}

function resumeRoles(text: string): Role[] {
  return parseResume(text).entries.flatMap((e) => {
    const head = e.header.join(" | ");
    const range = head.match(RANGE)?.[0] ?? "";
    return e.bullets.length || range ? [{ org: "", title: "", head, range, body: e.bullets }] : [];
  });
}

// "October 2026 – Present" and "Oct 2026 - Present" are the same; a year alone matches any month in it.
function sameDates(a: string, b: string) {
  const [x, y] = [dates(a), dates(b)];
  if (x.length < 2 || y.length < 2) return true;
  const loose = /spring|summer|fall|autumn|winter/i.test(a + b);
  const year = (v: number) => Math.floor((v - 1) / 12);
  const bare = (v: number) => v % 12 === 0;
  return [0, 1].every((i) => {
    if (x[i].now || y[i].now) return x[i].now === y[i].now;
    if (loose || (bare(x[i].v) && !/dec/i.test(a)) || (bare(y[i].v) && !/dec/i.test(b))) {
      const yr = (d: { v: number }, s: string) => (bare(d.v) && !/dec/i.test(s) ? d.v / 12 : year(d.v));
      return yr(x[i], a) === yr(y[i], b);
    }
    return x[i].v === y[i].v;
  });
}

// The job title on a resume header: what's left without the employer, dates and place.
function resumeTitle(head: string, org: string) {
  const parts = head
    .replace(RANGE, " ")
    .split(/\s*[|,·]\s*|\s+[–—-]\s+|\s{2,}/)
    .map((x) => x.trim())
    .filter(Boolean);
  const at = parts.findIndex((x) => tokens(x).some((w) => TITLE.has(w)) && share(tokens(org), tokens(x)) < 0.5);
  if (at < 0) return "";
  // "Finance Intern New York | NY": the city runs into the title when the header uses tabs.
  const words = parts[at].split(" ");
  const last = words.findLastIndex((w) => tokens(w).some((t) => TITLE.has(t)));
  return /^[A-Z]{2}$/.test(parts[at + 1] ?? "") && last > 0 ? words.slice(0, last + 1).join(" ") : parts[at];
}

type Num = { kind: string; value: number; near: string[]; show: string };
const NUM = /(~\s?)?(\$\s?)?(\d[\d,]*(?:\.\d+)?)\s?(k|m|mm|b|bn|million|billion)?\b\s?(%|x\b)?(\+)?/gi;
const SCALE: Record<string, number> = { k: 1e3, m: 1e6, mm: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9 };
function numbers(line: string): Num[] {
  return [...line.matchAll(NUM)].flatMap((m) => {
    const value = Number(m[3].replace(/,/g, "")) * (SCALE[(m[4] ?? "").toLowerCase()] ?? 1);
    if (!m[2] && !m[5] && !m[4] && /^(19|20)\d{2}$/.test(m[3])) return [];
    const rest = line.slice(m.index! + m[0].length);
    const near = tokens(rest).filter((w) => !/^\d/.test(w)).slice(0, 2).map(stem);
    const show = line.slice(m.index!).trim().split(/\s+/).slice(0, 4).join(" ").replace(/[\s,.;:]+$/, "");
    return [{ kind: m[2] ? "$" : m[5] ? m[5].toLowerCase() : "#", value, near, show }];
  });
}

function numberRows(r: Role, l: Role): Pick<Mismatch, "resume" | "linkedin">[] {
  const theirs = l.body.map((x) => ({ line: x, words: tokens(x).filter((w) => !/^\d/.test(w)) }));
  const all = l.body.flatMap(numbers);
  const mine = r.body.flatMap(numbers);
  const in_ = (n: Num, list: Num[]) => list.some((x) => x.kind === n.kind && x.value === n.value);
  const out: Pick<Mismatch, "resume" | "linkedin">[] = [];
  for (const b of r.body) {
    const words = tokens(b).filter((w) => !/^\d/.test(w));
    // The LinkedIn line about the same thing.
    const best = theirs
      .map((t) => ({ ...t, s: Math.max(share(words, t.words), t.words.length >= 4 ? share(t.words, words) : 0) }))
      .sort((x, y) => y.s - x.s)[0];
    if (!best || best.s < 0.45) continue;
    const other = numbers(best.line);
    for (const n of numbers(b)) {
      if (in_(n, all)) continue;
      const pair = other.find((o) => o.kind === n.kind && !in_(o, mine) && o.near[0] !== undefined && n.near.includes(o.near[0]));
      if (pair) out.push({ resume: n.show, linkedin: pair.show });
    }
  }
  return out;
}

export function compareProfiles(resume: string, linkedin: string): Compared {
  const mine = resumeRoles(resume);
  const theirs = linkedinRoles(linkedin);
  const pairs = mine
    .flatMap((r, i) =>
      theirs.map((l, j) => {
        const org = share(tokens(l.org).filter((w) => !TITLE.has(w)), tokens(r.head));
        return { i, j, org, s: org + share(tokens(l.title), tokens(r.head)) / 2 + (r.range && sameDates(r.range, l.range) ? 0.4 : 0) };
      })
    )
    .filter((p) => p.org >= 0.6)
    .sort((a, b) => b.s - a.s);
  const usedR = new Set<number>();
  const usedL = new Set<number>();
  const rows: Mismatch[] = [];
  const kept = pairs.filter((p) => !usedR.has(p.i) && !usedL.has(p.j) && usedR.add(p.i) && usedL.add(p.j)).sort((a, b) => a.i - b.i);
  for (const { i, j } of kept) {
    const [r, l] = [mine[i], theirs[j]];
    const add = (field: Mismatch["field"], a: string, b: string) => rows.push({ role: l.org, field, resume: a, linkedin: b });
    const t = resumeTitle(r.head, l.org);
    const [lt, rt] = [tokens(l.title), tokens(t)];
    const rank = (a: string[], b: string[]) => a.some((w) => RANK.includes(w) && !b.includes(w));
    if (t && l.title && (Math.max(share(lt, rt), share(rt, lt)) < 0.5 || rank(lt, tokens(r.head)) || rank(rt.filter((w) => !tokens(l.org).includes(w)), lt))) add("Title", t, l.title);
    if (r.range && !sameDates(r.range, l.range)) add("Dates", r.range, l.range);
    numberRows(r, l).forEach((n) => add("Number", n.resume, n.linkedin));
  }
  return { roles: kept.length, rows };
}
