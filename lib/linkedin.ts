import { suiteCovers } from "./suites";
// Splits LinkedIn text into its sections. Handles both layouts people bring:
// text copied off the profile page, and LinkedIn's "Save to PDF" export
// (sidebar first: Contact, Top Skills, Languages... then name, headline, Summary).

export type LinkedInParts = {
  headline: string | null;
  about: string;
  activity: string;
  recommendations: string;
  experience: string;
  education: string;
  featured: string; // what's already pinned
  certifications: string; // Licenses & certifications: names a skill as much as the Skills list does
  // Text he wrote himself and can edit: headline, About, Experience, Projects, Volunteering, Honors.
  // Not posts, comments, recommendations others wrote, or LinkedIn's sidebars.
  own: string;
  skills: string[];
  skillCount: number; // the count on the Skills heading, else at least this many: the named skills plus the most any one role hides behind "+N skills"
  skillCountExact: boolean; // it came off the heading
  url: string | null;
  sections: string[]; // canonical names found, in order
};

const HEADINGS: Record<string, string> = {
  about: "about",
  summary: "about",
  experience: "experience",
  education: "education",
  skills: "skills",
  "top skills": "skills",
  featured: "featured",
  activity: "activity",
  "licenses & certifications": "certifications",
  "licenses and certifications": "certifications",
  certifications: "certifications",
  "honors & awards": "honors",
  "honors-awards": "honors",
  "honors and awards": "honors",
  recommendations: "recommendations",
  projects: "projects",
  "volunteer experience": "volunteering",
  volunteering: "volunteering",
  languages: "languages",
  publications: "publications",
  patents: "patents",
  courses: "courses",
  organizations: "organizations",
  interests: "interests",
  highlights: "highlights",
  services: "services",
  causes: "causes",
  "test scores": "test scores",
  contact: "contact",
  // Page furniture: kept as their own blocks so their lines don't spill into a real section.
  analytics: "other",
  "connected apps": "other",
  "profile language": "other",
  "public profile & url": "other",
  "people you may know": "other",
  "you might like": "other",
  "who your viewers also viewed": "other",
};

// Lines LinkedIn adds around the top card that are never the headline.
const NOISE =
  /^(\(?(he|she|they)\/(him|her|them|his|hers|theirs)\)?|·?\s*(1st|2nd|3rd\+?)|contact info|message|more|follow|connect|open to|add profile section|enhance profile|resources|.*\b\d[\d,+]*\s+(connections|followers)\b.*|.*\bmutual connections?\b.*|.*\b(also )?follow(s|ed by)\b.*|see more|…see more|show all.*|edit)$/i;

// LinkedIn's own page text (mutual connections, follower counts, buttons): he can't edit it.
export const isPageChrome = (line: string) => NOISE.test(line.trim());

const MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december";
// "Jun 2023 - Aug 2023 (3 months)", "2 yrs 4 mos", "Present". Dates aren't results.
export const DATE_LINE = new RegExp(
  `\\b((${MONTHS})\\s+(19|20)\\d{2}|present|\\d+\\s+(yrs?|years?|mos?|months?))\\b`,
  "i"
);

function heading(line: string) {
  // The profile page now puts a count on some headings: "Skills (44)", "Licenses & certifications (3)".
  const key = line.toLowerCase().replace(/\s+/g, " ").replace(/:$/, "").replace(/\s*\(\d[\d,]*\)$/, "").trim();
  return HEADINGS[key] ?? null;
}

const JOB_WORD =
  /\b(Professional|Manager|Analyst|Engineer|Developer|Director|Leader|Lead|Head|Founder|Co-Founder|Consultant|Specialist|Associate|Student|Intern|Designer|Scientist|Researcher|Executive|Officer|President|Partner|Strategist|Recruiter|Marketer|Advisor|Architect|Coordinator|Administrator|Accountant|Attorney|Nurse|Physician|Teacher|Professor|Owner|Operator|Writer|Editor|Producer|Representative)\b/;
function nameLike(line: string) {
  if (line.length > 40 || /[\d,|@:·•()/]/.test(line) || heading(line)) return false;
  const words = line.split(/\s+/);
  return words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Z][A-Za-z'.-]*$/.test(w));
}

const PLACE = /\b(united states|united kingdom|canada|india|germany|france|australia|singapore|area|metropolitan|region)\b/i;
const STATE_CODE = /,\s*[A-Z]{2}$/; // "Boston, MA"
function locationLike(line: string) {
  if (/contact info/i.test(line)) return true;
  if (!line.includes(",") || /[\d|@]/.test(line) || line.split(/\s+/).length > 8) return false;
  const parts = line.split(",").map((p) => p.trim()).filter(Boolean);
  return parts.every((p) => /^[A-Z]/.test(p)) && (PLACE.test(line) || STATE_CODE.test(line));
}

// LinkedIn's side panels ("People you may know", "More profiles for you"...) show other
// people and change on every load. A copied page includes them, so the same profile read
// twice gave different text and a different grade. Everything from the first panel heading
// on is dropped. Only whole-line headings match, so a sentence in About never cuts.
const SIDE_PANEL = /^(more profiles for you|explore premium profiles|people you may know|you might like|people also viewed|other similar profiles|people similar to .+|others named .+|explore more posts|explore collaborative articles|pages for you|add new skills with these courses|promoted|who your viewers also viewed)$/i;
export function profileOnly(text: string): string {
  const lines = text.split(/\r?\n/);
  const cut = lines.findIndex((l, i) => i > 3 && SIDE_PANEL.test(l.replace(/\s+/g, " ").trim()));
  const kept = cut === -1 ? lines : lines.slice(0, cut);
  // Under Interests (now "Following"), the follower counts are other pages' and tick up between reads.
  const interests = kept.findIndex((l) => /^(interests|following)$/i.test(l.trim()));
  return kept
    .filter((l, i) => interests === -1 || i < interests || !/^[\d,.]+\s*[kmb]?\s+followers$/i.test(l.trim()))
    .join("\n")
    .trim();
}

export function parseLinkedIn(text: string): LinkedInParts {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  // Group lines under the heading above them.
  const blocks: { name: string; lines: string[] }[] = [{ name: "top", lines: [] }];
  for (const l of lines) {
    const h = heading(l);
    if (h) {
      // Copied page text repeats headings ("About\nAbout"). Keep one block.
      const last = blocks[blocks.length - 1];
      if (last.name === h && last.lines.length === 0) continue;
      blocks.push({ name: h, lines: [] });
    } else blocks[blocks.length - 1].lines.push(l);
  }
  const body = (name: string) =>
    blocks
      .filter((b) => b.name === name)
      .flatMap((b) => b.lines)
      .filter((l) => !/^…?see more$/i.test(l))
      .join("\n")
      .replace(/…\s*see more/gi, "")
      .trim();

  // Headline: the line(s) right after the name, before the location.
  // Only look near the first main heading, where the top card sits in both layouts.
  const mainIdx = lines.findIndex((l) => ["about", "experience"].includes(heading(l) ?? ""));
  const end = mainIdx === -1 ? Math.min(lines.length, 15) : mainIdx;
  let headline: string | null = null;
  for (let i = mainIdx === -1 ? 0 : Math.max(0, end - 12); i < end && !headline; i++) {
    // Two name-like lines in a row ("Dean's List" then "Jordan Miles"): the later one is the name.
    if (!nameLike(lines[i]) || (i + 1 < end && nameLike(lines[i + 1]))) continue;
    const parts: string[] = [];
    for (let j = i + 1; j < end && parts.length < 3; j++) {
      const l = lines[j];
      if (heading(l) || locationLike(l) || /^[·•]$/.test(l)) break;
      // On the page the location sits just before "·" and "Contact info", with or without a
      // comma ("San Francisco Bay Area"), so the line before those ends the headline.
      if (parts.length && /^([·•]|contact info)$/i.test(lines[j + 1] ?? "")) break;
      if (NOISE.test(l)) {
        if (parts.length) break;
        continue;
      }
      parts.push(l);
    }
    const joined = parts.join(" ").trim();
    // "Senior Healthcare Analytics Professional" looks like a name by shape; a job word says it isn't.
    if (joined.length >= 3 && (!nameLike(joined) || JOB_WORD.test(joined))) headline = joined.slice(0, 260);
  }

  // The PDF wraps the URL across lines: "www.linkedin.com/in/ben-" + "singer (LinkedIn)".
  const flat = text.replace(/-\s*\n\s*/g, "-").replace(/\/\s*\n\s*/g, "/");
  const url = flat.match(/linkedin\.com\/in\/([A-Za-z0-9_%-]+)/i)?.[1] ?? null;

  // "Top skills" on the page is one line: "SQL • Python • Tableau". Split it on the bullets.
  const clean = (s: string) => s.replace(/^[•·\-–*]\s*/, "").trim();
  const keep = (s: string) => !!s && s.length <= 50 && !/\d|endorse|show all|passed linkedin|skill assessment/i.test(s);
  // "Skills (44)" says how many there are. The bookmark puts all the names first, so anything
  // past that count is the page's own lines (where a skill was used). "Analyst at Acme" is one too.
  const headed = Number(text.match(/^\s*skills \((\d+)\)\s*$/im)?.[1] ?? 0);
  const named = body("skills")
    .split("\n")
    .flatMap((l) => l.split(/\s+[•·|]\s+/))
    .map(clean)
    .filter((l) => keep(l) && !/\s(at|@)\s/i.test(l));
  const listed = headed ? named.slice(0, headed) : named;
  // Each role and school tags its skills: "CRM, Go-to-Market Strategy and +5 skills". The
  // profile page shows no full Skills list, so these tags are the rest of the evidence.
  let hidden = 0;
  const tagged: string[] = [];
  for (const l of lines) {
    const m = l.match(/^(.{3,300}?) and \+(\d+) skills?$/i);
    if (!m) continue;
    tagged.push(...m[1].split(/,\s*/).map(clean).filter(keep));
    hidden = Math.max(hidden, Number(m[2]));
  }
  const skills = [...new Set([...listed, ...tagged])];

  return {
    headline,
    about: body("about"),
    activity: body("activity"),
    recommendations: body("recommendations"),
    experience: body("experience") || body("projects"),
    education: body("education"),
    featured: body("featured"),
    certifications: body("certifications"),
    own: [headline ?? "", body("about"), body("experience"), body("projects"), body("volunteering"), body("honors")].filter(Boolean).join("\n"),
    skills,
    skillCount: headed || skills.length + hidden,
    skillCountExact: headed > 0,
    url,
    sections: [...new Set(blocks.map((b) => b.name).filter((n) => n !== "top" && n !== "other"))],
  };
}

// LinkedIn's default URL ends in a random suffix: /in/ben-singer-4a1b2c3d or /in/ben-singer-123456789.
// A name with a short number people pick themselves (/in/benjamin-singer7, /in/ben-singer-23) is custom.
export function customUrl(slug: string) {
  const parts = slug.toLowerCase().split("-");
  if (parts.length < 2) return true;
  const last = parts[parts.length - 1];
  const digits = (last.match(/\d/g) ?? []).length;
  const pureDigits = /^\d{6,}$/.test(last);
  const randomMix = last.length >= 6 && /^[a-z0-9]+$/.test(last) && digits >= 2 && /[a-z]/.test(last) && /\d[a-z]|[a-z]\d.*\d/.test(last) && !/^[a-z]+\d{1,3}$/.test(last);
  return !(pureDigits || randomMix);
}

export type Place = "headline" | "about" | "experience" | "skills";
export type KeywordHit = { term: string; in: Place[]; onet?: boolean; proof?: string };

const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Loose stem so "DCF Modeling" finds "DCF model" and "Pitch Book" finds "pitch books".
function stem(w: string) {
  return w.length > 5 ? w.slice(0, w.length - 3) : w;
}

export function has(hay: string, term: string) {
  const t = term.toLowerCase().trim();
  if (!t) return false;
  // "Apache Kafka" is found by "Kafka", "Microsoft Excel" by "Excel".
  const bare = t.replace(/^(apache|microsoft|ms|google|amazon|aws|adobe|oracle|ibm)\s+/, "");
  if (bare !== t && bare.length > 2 && has(hay, bare)) return true;
  if (suiteCovers(t, hay)) return true;
  // Whole phrase, with an optional plural "s".
  if (new RegExp(`(^|[^a-z0-9])${esc(t)}s?([^a-z0-9]|$)`, "i").test(hay)) return true;
  // Or every word of it, stemmed, on one line.
  const words = t.split(/[\s/-]+/).filter((w) => w.length > 1);
  if (words.length < 2) return false;
  const res = words.map((w) => new RegExp(`(^|[^a-z0-9])${esc(stem(w))}`, "i"));
  return hay.split("\n").some((line) => res.every((r) => r.test(line)));
}

// Where each search term shows up. Server-side, so it can't be made up.
export function keywordCoverage(terms: string[], parts: LinkedInParts, headline: string | null): KeywordHit[] {
  const where: Record<Place, string> = {
    headline: headline ?? "",
    about: parts.about,
    experience: parts.experience,
    skills: [...parts.skills, parts.certifications].join("\n"),
  };
  return [...new Set(terms.map((t) => t.trim()).filter(Boolean))].slice(0, 12).map((term) => ({
    term,
    in: (Object.keys(where) as Place[]).filter((p) => has(where[p], term)),
  }));
}

// ---------- Signals read off the copied page ----------
// LinkedIn doesn't offer these through any free API, but a copied profile page
// carries them as text: "500+ connections", a Featured section, Recommendations,
// post ages in Activity ("2w", "3d"), the Open to Work card.

export type SignalRead = {
  signals: Partial<Record<"featured" | "recommendation" | "connections" | "posted" | "openToWork", boolean>>;
  values: Partial<Record<string, string>>;
  fullPage: boolean; // copied off the profile page, not the PDF or a partial paste
};

const AGE = /(?:^|[\s•·])(\d{1,2})\s?(h|hr|hrs|d|w|wk|wks|mo|mos|y|yr|yrs)\b/gi;
const DAYS: Record<string, number> = { h: 0, hr: 0, hrs: 0, d: 1, w: 7, wk: 7, wks: 7, mo: 30, mos: 30, y: 365, yr: 365, yrs: 365 };

export function detectSignals(text: string, p: LinkedInParts): SignalRead {
  const signals: SignalRead["signals"] = {};
  const values: SignalRead["values"] = {};
  const conn = text.match(/\b(\d[\d,]*)(\+)?\s+connections\b/i);
  const fullPage = Boolean(conn) || p.sections.includes("activity");

  if (conn) {
    const n = parseInt(conn[1].replace(/,/g, ""), 10);
    signals.connections = n >= 500;
    values.connections = `${conn[1]}${conn[2] ?? ""}`;
  }

  if (p.sections.includes("featured")) signals.featured = true;
  else if (fullPage) signals.featured = false;

  const recs = p.recommendations;
  if (/haven'?t received|no recommendations|ask for a recommendation/i.test(recs)) signals.recommendation = false;
  else if (p.sections.includes("recommendations") && recs.replace(/\b(received|given)\b/gi, "").trim().length > 20)
    signals.recommendation = true;
  else if (fullPage) signals.recommendation = false;

  const act = p.activity;
  if (/(hasn'?t posted|haven'?t posted|will be displayed here|no recent activity|nothing to see)/i.test(act)) {
    signals.posted = false;
  } else {
    const ages = [...act.matchAll(AGE)].map((m) => parseInt(m[1], 10) * DAYS[m[2].toLowerCase()]);
    if (ages.length) {
      const newest = Math.min(...ages);
      signals.posted = newest <= 30;
      values.posted = newest === 0 ? "Today" : `${newest}d ago`;
    } else if (fullPage && !p.sections.includes("activity")) signals.posted = false;
  }

  // The card or hashtag, never "open to work" inside a sentence.
  if (/^(#\s?open\s?to\s?work|open to work)$/im.test(text)) signals.openToWork = true;

  return { signals, values, fullPage };
}
