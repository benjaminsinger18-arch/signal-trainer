// Deterministic resume checks. Same text in, same numbers out; the LLM can't move these.
// Weights borrowed from open-source ATS scorers (action verbs, quantified impact,
// weak phrases, length, sections, contact), tuned for students.
import type { Check, CraftReport, Mode, Visuals } from "./schema";
import { CHECKS, CHECKS_WEIGHT, SIGNALS, pts as P } from "./pillars";
import type { Layout } from "./layout";
import { customUrl, DATE_LINE, detectSignals, parseLinkedIn, type LinkedInParts } from "./linkedin";

const VERBS = new Set(
  `accelerated achieved acquired analyzed architected automated boosted built captured championed closed coached co-founded cofounded
  conceived converted created cut debugged decreased delivered designed developed directed doubled drafted drove earned eliminated
  engineered established exceeded executed expanded forecasted founded generated grew hired identified implemented improved increased
  initiated installed instituted interviewed launched led managed mentored modeled negotiated opened optimized orchestrated organized
  originated overhauled owned pioneered pitched produced programmed published raised ran rebuilt recruited redesigned reduced
  refactored restructured revamped saved scaled secured shipped simplified sold sourced spearheaded started streamlined structured
  taught tested tripled trained transformed valued won wrote prospected qualified booked researched presented authored audited
  coordinated planned evaluated assessed partnered collaborated facilitated deployed migrated prototyped trained underwrote
  valued priced built-out benchmarked consolidated captured`
    .split(/\s+/)
    .filter(Boolean)
);

const WEAK = /\b(responsible for|helped|assisted|assisting|participated|involved in|worked on|tasked with|duties included|exposure to|supported|in charge of|familiar with)\b/gi;
const BUZZ = /\b(hard[- ]?working|team player|detail[- ]oriented|self[- ]starter|passionate|results[- ]driven|motivated|go[- ]getter|synergy|dynamic|think outside the box|excellent communication|fast learner|people person|proactive)\b/gi;
const BULLET = /^\s*[•●▪◦■\-–*·➢►]\s*/;
const YEAR = /\b(19|20)\d{2}\b/g;
const NUMBER = /(\d|%|\$|£|€|\b(two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand|million|billion)\b)/i;

function bulletLines(text: string) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const marked = lines.filter((l) => BULLET.test(l)).map((l) => l.replace(BULLET, ""));
  if (marked.length >= 3) return marked;
  // No bullet glyphs (common in PDF extraction): take sentence-like lines.
  return lines.filter((l) => {
    const w = l.split(/\s+/).length;
    return w >= 6 && w <= 45 && /^[A-Za-z]/.test(l) && !/@|\|/.test(l);
  });
}

function firstWord(l: string) {
  return (l.match(/^[A-Za-z-]+/)?.[0] ?? "").toLowerCase();
}

// Up to 3 offending lines, trimmed, so the UI can point at them.
function show(lines: string[]) {
  return lines.slice(0, 3).map((l) => (l.length > 90 ? l.slice(0, 87).trimEnd() + "…" : l));
}

function ratio(n: number, d: number) {
  return d ? n / d : 0;
}

// Lost check points -> overall grade points, to one decimal.
function toGain(lostPts: number, max: number) {
  return max ? Math.round(Math.max(0, (lostPts / max) * CHECKS_WEIGHT) * 10) / 10 : 0;
}

function grade(v: number, good: number, ok: number): Check["status"] {
  return v >= good ? "good" : v >= ok ? "ok" : "bad";
}

export function craftReport(
  text: string,
  mode: Mode,
  pages: number | null,
  headlineOverride?: string | null,
  layout?: Layout | null,
  visuals?: Visuals | null
): CraftReport {
  if (mode === "linkedin") return linkedinReport(text, headlineOverride, undefined, visuals);
  const bullets = bulletLines(text);
  const n = bullets.length;
  const noVerb = bullets.filter((b) => !VERBS.has(firstWord(b)));
  const noNum = bullets.filter((b) => !NUMBER.test(b.replace(YEAR, "")));
  const verbHits = n - noVerb.length;
  const numHits = n - noNum.length;
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const weakLines = lines.filter((l) => new RegExp(WEAK.source, "i").test(l));
  const buzzLines = lines.filter((l) => new RegExp(BUZZ.source, "i").test(l));
  const weak = [...new Set((text.match(WEAK) ?? []).map((w) => w.toLowerCase()))];
  const weakCount = (text.match(WEAK) ?? []).length;
  const buzz = [...new Set((text.match(BUZZ) ?? []).map((w) => w.toLowerCase()))];
  const words = text.split(/\s+/).filter(Boolean).length;
  const avgLen = n ? Math.round(bullets.reduce((s, b) => s + b.split(/\s+/).length, 0) / n) : 0;
  const pronouns = mode === "resume" ? (text.match(/\b(I|me|my)\b/g) ?? []).length : 0;

  const verbR = ratio(verbHits, n);
  const numR = ratio(numHits, n);

  const checks: Check[] = [];
  const pts: number[] = [];

  checks.push({
    label: "Action verbs",
    value: `${verbHits}/${n} lines`,
    status: grade(verbR, 0.75, 0.45),
    tip: verbR >= 0.75 ? "Strong openers." : "Open every bullet with a verb. Built. Led. Sold.",
    examples: verbR < 1 ? show(noVerb) : [],
  });
  pts.push(P("resume", "Action verbs") * Math.min(1, verbR / 0.8));

  checks.push({
    label: "Numbers",
    value: `${numHits}/${n} lines`,
    status: grade(numR, 0.6, 0.3),
    tip: numR >= 0.6 ? "Proof on most lines." : "Half your bullets need a number. %, $, count.",
    examples: numR < 1 ? show(noNum) : [],
  });
  pts.push(P("resume", "Numbers") * Math.min(1, numR / 0.6));

  checks.push({
    label: "Weak phrases",
    value: weakCount ? weak.slice(0, 3).map((w) => `“${w}”`).join(", ") : "None",
    status: weakCount === 0 ? "good" : weakCount <= 2 ? "ok" : "bad",
    tip: weakCount ? "Helped = didn't own it. Say what you did." : "Clean.",
    examples: show(weakLines),
  });
  pts.push(P("resume", "Weak phrases") * Math.max(0, 1 - weakCount / 5));

  checks.push({
    label: "Buzzwords",
    value: buzz.length ? buzz.slice(0, 3).map((w) => `“${w}”`).join(", ") : "None",
    status: buzz.length === 0 ? "good" : buzz.length === 1 ? "ok" : "bad",
    tip: buzz.length ? "Show it, don't claim it." : "Clean.",
    examples: show(buzzLines),
  });
  pts.push(P("resume", "Buzzwords") * Math.max(0, 1 - buzz.length / 3));

  if (mode === "resume") {
    // 350-1,000 words on one page.
    const inRange = words >= 350 && words <= 1000;
    const onePage = pages === null || pages === 1;
    const lenStatus: Check["status"] =
      inRange && onePage ? "good" : (words >= 250 && words <= 1200 && onePage) || (inRange && pages === 2) ? "ok" : "bad";
    checks.push({
      label: "Length",
      value: pages ? `${pages} page${pages > 1 ? "s" : ""}, ${words} words` : `${words} words`,
      status: lenStatus,
      tip:
        words < 350
          ? `Thin. ${350 - words}+ words short. Add a project or results.`
          : !onePage
            ? "One page. Cut the weakest role."
            : words > 1000
              ? `Too long. Cut ${words - 1000}+ words.`
              : "Right size.",
    });
    pts.push(P("resume", "Length") * (lenStatus === "good" ? 1 : lenStatus === "ok" ? 0.5 : 0));

    const sections = ["education", "experience", "skills", "(projects|leadership|activities|involvement)"];
    const found = sections.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(text)).length;
    checks.push({
      label: "Sections",
      value: `${found}/4`,
      status: grade(found, 4, 3),
      tip: found >= 4 ? "Standard layout." : "Need Education, Experience, Projects, Skills.",
    });
    pts.push(P("resume", "Sections") * (found / 4));

    // Blank space, measured off the PDF layout.
    if (layout) {
      const b = layout.bottomIn;
      const widest = Math.max(layout.marginIn.left, layout.marginIn.right, layout.marginIn.top);
      const bottomPts = b <= 1 ? 6 : b <= 2 ? 3 : 0;
      const marginPts = widest <= 1.05 ? 2.5 : widest <= 1.5 ? 1 : 0;
      const gapPts = layout.gaps <= 1 ? 1.5 : layout.gaps <= 3 ? 0.75 : 0;
      // Two columns cost 3 of the 10: recruiters scan one column top to bottom (Ladders
      // eye-tracking study, 2018), and many applicant systems read columns out of order.
      const colPts = layout.columns === 2 ? 3 : 0;
      const got = (Math.max(0, bottomPts + marginPts + gapPts - colPts) / 10) * P("resume", "Space use");
      const status: Check["status"] = got >= 8 ? "good" : got >= 5 ? "ok" : "bad";
      checks.push({
        label: "Space use",
        value: layout.columns === 2 ? "Two columns" : b > 1 ? `${b.toFixed(1)} in empty at bottom` : `${Math.round(layout.fill * 100)}% of page used`,
        status,
        tip: layout.columns === 2
          ? "Two columns. Recruiters read one column top to bottom in a 7-second scan, and many applicant systems scramble columns. Move to one column."
          : b > 1
            ? `Bottom ${b.toFixed(1)} in is blank. Add a project, or widen bullets to fill it.`
            : widest > 1.05
              ? `Margins up to ${widest.toFixed(1)} in. Use 0.5 to 0.75 in and fit more proof.`
              : layout.gaps > 1
                ? `${layout.gaps} big gaps between sections. Tighten the spacing.`
                : "Uses the page.",
      });
      pts.push(got);
    } else {
      checks.push({ label: "Space use", value: "PDF only", status: "ok", tip: "Upload a PDF to check blank space.", info: true });
      pts.push(0);
    }

    const contact = [/[\w.+-]+@[\w-]+\.[\w.]+/, /\+?\d[\d\s().-]{8,}\d/, /linkedin\.com/i].filter((r) => r.test(text)).length;
    checks.push({
      label: "Contact",
      value: `${contact}/3`,
      status: grade(contact, 3, 2),
      tip: contact >= 3 ? "Email, phone, LinkedIn." : "Add email, phone and LinkedIn URL.",
    });
    pts.push(P("resume", "Contact") * (contact / 3));
  }

  const lenOk = avgLen >= 10 && avgLen <= 28;
  checks.push({
    label: "Bullet length",
    value: `${avgLen} words avg`,
    status: lenOk ? "good" : avgLen && avgLen <= 35 ? "ok" : "bad",
    tip: avgLen > 28 ? "Too long. One line each." : avgLen < 10 ? "Too short. Add the result." : "Tight.",
    examples: show(bullets.filter((b) => { const w = b.split(/\s+/).length; return w > 30 || w < 8; })),
  });
  pts.push(P("resume", "Bullet length") * (lenOk ? 1 : 0.4));

  if (pronouns > 0) {
    checks.push({
      label: "First person",
      value: `${pronouns}×`,
      status: "bad",
      tip: "Drop I, me, my.",
      examples: show(lines.filter((l) => /\b(I|me|my)\b/.test(l))),
    });
    pts.push(-P("resume", "First person"));
  }

  // The checks' points add up to 100 (lib/pillars.ts). It used to divide by 120,
  // which capped this score at 83.
  // Unmeasured checks (Space use without a PDF) leave the total.
  const max = CHECKS.resume.filter((c) => !c.penalty && !(c.label === "Space use" && !layout)).reduce((s, c) => s + c.points, 0);
  const score = Math.round(Math.max(0, Math.min(100, (pts.reduce((a, b) => a + b, 0) / max) * 100)));
  // What each check could still add to the overall grade (checks are 20% of it).
  checks.forEach((c, i) => {
    const def = CHECKS.resume.find((d) => d.label === c.label);
    const cap = def && !def.penalty && !c.info ? def.points : 0;
    c.gain = toGain(cap - pts[i], max);
  });
  const weakBullets = bullets.filter((b) => !VERBS.has(firstWord(b)) || !NUMBER.test(b.replace(YEAR, ""))).length;
  return { score: n === 0 ? Math.min(score, 30) : score, checks, pages, weakBullets };
}

// ---------- LinkedIn ----------
// Its own rules, from open-source LinkedIn graders and recruiter guides:
// the headline is the top search field, About folds after ~265 characters,
// first person is right in About, skills are a search index.

const LI_BUZZ = /\b(guru|ninja|rockstar|wizard|visionary|thought leader|aspiring|seasoned|proven track record|world[- ]class|serial entrepreneur|growth hacker)\b/gi;
const GENERIC_HEADLINE = /\b(student at|aspiring|seeking|looking for|open to (new )?(opportunities|work)|in search of)\b/i;
// Words a recruiter would type: roles, functions, tools.
const ROLE_TERMS =
  /\b(analyst|associate|engineer|developer|designer|scientist|consultant|banker|banking|investment|equity|finance|financial|accounting|accountant|trader|trading|sales|account executive|sdr|bdr|business development|marketing|marketer|growth|product|operations|ops|strategy|founder|co-founder|cofounder|manager|lead|director|head of|researcher|writer|data|software|ai|ml|sql|python|excel|valuation|dcf|modeling|m&a|private equity|venture|real estate|supply chain|recruiter|recruiting|customer success|economics|cfa|cpa)\b/i;
const PROOF = /(\d|\$|%|\bex-[A-Z]|\b(cfa|cpa|mba|phd|summa|magna|dean'?s list|award|winner|won|1st|first place|founder|co-founder|cofounder)\b|\s(at|@)\s?[A-Z])/i;
const BAD_OPEN = /^(hi|hello|hey|welcome|thanks for|thank you for|my name is)\b/i;
const GENERIC_SKILL =
  /^(leadership|communication|communications|teamwork|team work|team leadership|microsoft office|microsoft word|microsoft powerpoint|powerpoint|public speaking|time management|problem solving|customer service|management|research|social media|interpersonal skills|critical thinking|organization|hard working)$/i;

function liBullets(experience: string) {
  return bulletLines(experience).filter((l) => !DATE_LINE.test(l));
}

export function linkedinReport(text: string, headlineOverride?: string | null, parsed?: LinkedInParts, visuals?: Visuals | null): CraftReport {
  const p = parsed ?? parseLinkedIn(text);
  const headline = p.headline ?? headlineOverride ?? null;
  const checks: Check[] = [];
  let earned = 0;
  let max = 0;
  const lost = new Map<Check, number>();
  const add = (c: Check, pts: number, of: number) => {
    checks.push(c);
    lost.set(c, of - pts);
    earned += pts;
    max += of;
  };

  // Headline: 15
  if (headline) {
    const len = headline.length;
    const generic = GENERIC_HEADLINE.test(headline);
    const lenPts = len >= 60 && len <= 220 ? 5 : len >= 30 ? 2 : 0;
    const termPts = ROLE_TERMS.test(headline) ? 5 : 0;
    const proofPts = PROOF.test(headline) ? 5 : 0;
    const pts = generic ? 0 : lenPts + termPts + proofPts;
    add(
      {
        label: "Headline",
        value: generic ? "Generic" : `${len} chars`,
        status: pts >= 12 ? "good" : pts >= 7 ? "ok" : "bad",
        tip: generic
          ? "“Student at” wastes the most-read line. Say what you do."
          : !termPts
            ? "No role a recruiter would search. Put it first."
            : !proofPts
              ? "Add one proof: a number, a company, an award."
              : len < 60
                ? "Room for 220 characters. Use more."
                : "Searchable, with proof.",
        examples: [headline.length > 90 ? headline.slice(0, 87).trimEnd() + "…" : headline],
      },
      pts,
      P("linkedin", "Headline")
    );
  } else {
    checks.push({ label: "Headline", value: "Not found", status: "ok", tip: "Paste from the top of your profile so the headline comes along.", info: true });
  }

  // About: above the fold, length, voice
  const about = p.about;
  if (!about) {
    const aboutMax = ["Above the fold", "About length", "Voice"].reduce((s, l) => s + P("linkedin", l), 0);
    add({ label: "About", value: "Missing", status: "bad", tip: "Write one. The top 3 lines are prime space." }, 0, aboutMax);
  } else {
    const fold = about.replace(/\s+/g, " ").slice(0, 265);
    const goodOpen = !BAD_OPEN.test(fold);
    const foldProof = NUMBER.test(fold.replace(YEAR, "")) || ROLE_TERMS.test(fold);
    const foldMax = P("linkedin", "Above the fold");
    const foldPts = ((goodOpen ? 1 : 0) + (foldProof ? 1 : 0)) * (foldMax / 2);
    add(
      {
        label: "Above the fold",
        value: `${foldPts}/${foldMax}`,
        status: foldPts === foldMax ? "good" : foldPts > 0 ? "ok" : "bad",
        tip: !goodOpen ? "“Hi, I'm” burns the only lines most people read." : !foldProof ? "First 3 lines: no role, no number." : "Opens strong.",
        examples: foldPts < foldMax ? [fold.length > 120 ? fold.slice(0, 117).trimEnd() + "…" : fold] : [],
      },
      foldPts,
      foldMax
    );

    const chars = about.length;
    const lenStatus: Check["status"] = chars >= 1000 && chars <= 2600 ? "good" : chars >= 300 ? "ok" : "bad";
    add(
      {
        label: "About length",
        value: `${chars} chars`,
        status: lenStatus,
        tip: chars < 300 ? "Too thin to say anything." : chars < 1000 ? "Room for 2 more wins." : chars > 2600 ? "Over LinkedIn's limit." : "Right size.",
      },
      P("linkedin", "About length") * (lenStatus === "good" ? 1 : lenStatus === "ok" ? 0.6 : 0),
      P("linkedin", "About length")
    );

    const first = (about.match(/\b(I|I'm|I've|I'd|my|me)\b/g) ?? []).length;
    const third = (about.match(/\b(he|she|his|her)\b/gi) ?? []).length;
    const voice: Check["status"] = first > 0 && first >= third ? "good" : third > first ? "bad" : "ok";
    add(
      {
        label: "Voice",
        value: third > first ? "Third person" : first ? "First person" : "No voice",
        status: voice,
        tip: voice === "good" ? "Sounds like you." : voice === "bad" ? "Third person reads like a press release. Use I." : "Write it as you. I built, I sold.",
      },
      P("linkedin", "Voice") * (voice === "good" ? 1 : voice === "ok" ? 0.4 : 0),
      P("linkedin", "Voice")
    );
  }

  // Experience written as outcomes: 12
  const bullets = liBullets(p.experience || text.replace(about, ""));
  const noNum = bullets.filter((b) => !NUMBER.test(b.replace(YEAR, "")));
  const numR = ratio(bullets.length - noNum.length, bullets.length);
  if (bullets.length) {
    add(
      {
        label: "Numbers",
        value: `${bullets.length - noNum.length}/${bullets.length} lines`,
        status: grade(numR, 0.5, 0.25),
        tip: numR >= 0.5 ? "Results, not duties." : "Experience reads as duties. Add %, $, counts.",
        examples: numR < 1 ? show(noNum) : [],
      },
      P("linkedin", "Numbers") * Math.min(1, numR / 0.5),
      P("linkedin", "Numbers")
    );
  } else {
    checks.push({ label: "Numbers", value: "No lines", status: "ok", tip: "No experience descriptions found. Add 2-3 lines per role.", info: true });
  }

  // Weak phrases and buzzwords: 8 each
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const weakCount = (text.match(WEAK) ?? []).length;
  const weak = [...new Set((text.match(WEAK) ?? []).map((w) => w.toLowerCase()))];
  add(
    {
      label: "Weak phrases",
      value: weakCount ? weak.slice(0, 3).map((w) => `“${w}”`).join(", ") : "None",
      status: weakCount === 0 ? "good" : weakCount <= 2 ? "ok" : "bad",
      tip: weakCount ? "Helped = didn't own it. Say what you did." : "Clean.",
      examples: show(lines.filter((l) => new RegExp(WEAK.source, "i").test(l))),
    },
    P("linkedin", "Weak phrases") * Math.max(0, 1 - weakCount / 5),
    P("linkedin", "Weak phrases")
  );
  const buzzAll = [...(text.match(BUZZ) ?? []), ...(text.match(LI_BUZZ) ?? [])];
  const buzz = [...new Set(buzzAll.map((w) => w.toLowerCase()))];
  add(
    {
      label: "Buzzwords",
      value: buzz.length ? buzz.slice(0, 3).map((w) => `“${w}”`).join(", ") : "None",
      status: buzz.length === 0 ? "good" : buzz.length === 1 ? "ok" : "bad",
      tip: buzz.length ? "Show it, don't claim it." : "Clean.",
      examples: show(lines.filter((l) => new RegExp(BUZZ.source, "i").test(l) || new RegExp(LI_BUZZ.source, "i").test(l))),
    },
    P("linkedin", "Buzzwords") * Math.max(0, 1 - buzz.length / 3),
    P("linkedin", "Buzzwords")
  );

  // Skills: 5
  const generic = p.skills.filter((s) => GENERIC_SKILL.test(s));
  const skillStatus: Check["status"] = !p.skills.length ? "bad" : p.skills.length >= 3 && generic.length / p.skills.length < 0.5 ? "good" : "ok";
  add(
    {
      label: "Skills",
      value: p.skills.length ? `${p.skills.length} listed${generic.length ? `, ${generic.length} generic` : ""}` : "None found",
      status: skillStatus,
      tip: !p.skills.length
        ? "Skills are what recruiters filter on. Add 10+."
        : generic.length
          ? "Swap soft skills for tools: SQL, DCF, Salesforce."
          : "Specific.",
      examples: generic.slice(0, 3),
    },
    P("linkedin", "Skills") * (skillStatus === "good" ? 1 : skillStatus === "ok" ? 0.4 : 0),
    P("linkedin", "Skills")
  );

  // Custom URL: 2, only when the text has one
  if (p.url) {
    const ok = customUrl(p.url);
    add(
      { label: "Custom URL", value: `/in/${p.url}`, status: ok ? "good" : "bad", tip: ok ? "Clean link." : "Drop the random digits. Settings → Edit URL." },
      ok ? P("linkedin", "Custom URL") : 0,
      P("linkedin", "Custom URL")
    );
  }

  // Read off the copied page: connections, Featured, recommendations, posts, Open to Work.
  // Anything the text doesn't show isn't counted either way.
  const { signals, values, fullPage } = detectSignals(text, p);
  for (const e of SIGNALS) {
    const v = signals[e.key];
    if (v === undefined) continue;
    if ("negative" in e && e.negative) {
      // Only ever found when it's on.
      if (v) add({ label: e.label, value: "On", status: "bad", tip: e.tip }, -e.points, 0);
    } else {
      add({ label: e.label, value: values[e.key] ?? (v ? "Yes" : "None"), status: v ? "good" : "bad", tip: v ? "Counts." : e.tip }, v ? e.points : 0, e.points);
    }
  }
  // Photo and banner, rated by AI from the images. No images: not counted either way.
  for (const [key, label, none] of [
    ["photo", "Photo", "No photo"],
    ["banner", "Banner", "Default banner"],
  ] as const) {
    const v = visuals?.[key];
    if (!v) continue;
    const of = P("linkedin", label);
    const score = v.present ? Math.max(0, Math.min(100, v.score)) : 0;
    const status: Check["status"] = !v.present ? "bad" : score >= 75 ? "good" : score >= 45 ? "ok" : "bad";
    const fallback =
      key === "photo"
        ? "Add a clear headshot: face filling most of the frame, good light, plain background. LinkedIn reports profiles with a photo get 21× more views and 36× more messages."
        : "Add a custom banner tied to your target field.";
    add({ label, value: v.present ? v.verdict || `${score}/100` : none, status, tip: status === "good" ? v.fix || "Counts." : v.fix || fallback }, Math.round(((of * score) / 100) * 10) / 10, of);
  }

  if (!fullPage) {
    checks.push({
      label: "Whole page",
      value: "Not pasted",
      status: "ok",
      tip: "Copy your whole profile page (Cmd+A, Cmd+C) to also grade connections, Featured, recommendations and posts.",
      info: true,
    });
  }

  const score = Math.round(Math.max(0, Math.min(100, max ? (earned / max) * 100 : 0)));
  checks.forEach((c) => (c.gain = toGain(lost.get(c) ?? 0, max)));
  const weakBullets = bullets.filter((b) => !NUMBER.test(b.replace(YEAR, "")) || !VERBS.has(firstWord(b))).length;
  return { score, checks, pages: null, weakBullets };
}

// Ben gate: his name in the header AND something only his resume has.
// Any other Ben, or any other Singer, gets graded straight.
const BEN_NAME = /\b(benjamin|ben)\s+(\w\.?\s+)?singer\b/i;
const BEN_MARKERS = /\b(flexoptix|nothing ai|babson)\b/i;

// The LinkedIn PDF puts its sidebar (contact, skills, awards) before the name.
export function isBenProfile(text: string, mode: Mode = "resume") {
  const header = text.slice(0, mode === "linkedin" ? 2500 : 400);
  return BEN_NAME.test(header) && BEN_MARKERS.test(text);
}

// Drop evidence quotes the model made up.
export function inText(quote: string, text: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[“”"'‘’]/g, "").replace(/\s+/g, " ").trim();
  return norm(text).includes(norm(quote));
}
