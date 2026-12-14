// How hard an industry is to break into in a given metro, as a small move on the overall grade.
// A hub (finance in New York, tech in the Bay Area) draws the strongest applicants, so the same
// profile lands a little lower there and a little higher where the field is thin. Modest on
// purpose: at most 3% of the score (a 70 becomes 68 in the toughest hub, 71 in the easiest).
//
// Levels are by industry x metro: 2 = the national hub, 1 = a major hub, 0 = typical, -1 = thin.
// Sources (read Dec 2026):
// - Finance: NY State Comptroller, "The Securities Industry in New York City" (Oct 2026): NYC holds
//   ~17% of U.S. securities jobs and the industry is ~19% of city GDP.
//   https://www.osc.ny.gov/files/reports/osdc/2026/pdf/nyc-securities-industry-2026.pdf
// - Big tech: CBRE, Scoring Tech Talent 2025: top U.S. markets Bay Area, Seattle, New York,
//   Austin, then DC, Dallas-Fort Worth, Boston.
//   https://www.cbre.com/insights/books/scoring-tech-talent-2025/what-are-the-top-ranked-tech-talent-markets
// - Startups: Carta, Top startup ecosystems 2025 (Bay Area 41% of U.S. startup cash raised,
//   New York 14%) and PitchBook Q4 2025 analyst note (Bay Area 22% of U.S. VC deals).
//   https://carta.com/data/top-startup-ecosystems-2025/
// - Healthcare & life sciences: CBRE, U.S. Life Sciences Talent Trends 2025: Boston-Cambridge,
//   Bay Area, DC-Baltimore and New York-New Jersey are the top R&D talent clusters.
//   https://www.cbre.com/insights/reports/us-life-sciences-talent-trends-2025
// - Media: Otis College Report on the Creative Economy 2025: LA is the largest film and TV
//   employer (~27% of U.S. film/TV jobs), New York second.
//   https://otis.edu/about/initiatives/documents/25-063-CreativeEconomy_Report4_250325.pdf
// - Industrials & energy: Dallas Fed, Houston economy profile: energy and mining ~9% of Houston jobs.
//   https://www.dallasfed.org/research/heart/houston
// - Consulting, real estate, government: BLS OEWS May 2025 location quotients (data/oews-metros.json):
//   management analysts 3.4x the U.S. concentration in DC, 1.6-1.7x in Boston, the Bay Area and
//   Chicago; producers/directors 3.8x in LA and 3.1x in New York; property managers ~2x in Dallas
//   and Miami. Consulting HQs (McKinsey NYC, BCG and Bain Boston, Kearney and Accenture Chicago)
//   set the rest.
import { cityFor } from "./markets";
import { LOCATION_FACTOR } from "./pillars";

type Level = -1 | 0 | 1 | 2;

const LEVELS: Record<string, Partial<Record<string, Level>>> = {
  finance: { "New York City": 2, "San Francisco Bay Area": 1, Boston: 1, Chicago: 1, Charlotte: 1, Seattle: -1, Denver: -1, Austin: -1, Atlanta: -1, "Washington, DC": -1 },
  consulting: { "New York City": 2, Boston: 2, Chicago: 2, "Washington, DC": 1, "San Francisco Bay Area": 1, Denver: -1, Austin: -1, Miami: -1, Charlotte: -1 },
  bigtech: { "San Francisco Bay Area": 2, Seattle: 2, "New York City": 1, Austin: 1, Chicago: -1, Atlanta: -1, Houston: -1, Charlotte: -1, Miami: -1, Philadelphia: -1 },
  startups: { "San Francisco Bay Area": 2, "New York City": 1, Boston: 1, "Los Angeles": 1, Houston: -1, Charlotte: -1, Philadelphia: -1, Atlanta: -1, Dallas: -1, "Washington, DC": -1 },
  consumer: { "New York City": 1, "Los Angeles": 1, Houston: -1, Charlotte: -1, "Washington, DC": -1 },
  healthcare: { Boston: 2, "San Francisco Bay Area": 1, "New York City": 1, "Washington, DC": 1, Philadelphia: 1, Denver: -1, Miami: -1, Austin: -1, Charlotte: -1 },
  industrial: { Houston: 2, Dallas: 1, "New York City": -1, Miami: -1 },
  realestate: { "New York City": 2, "Los Angeles": 1, "San Francisco Bay Area": 1, Miami: 1, Denver: -1, Austin: -1 },
  media: { "Los Angeles": 2, "New York City": 2, Houston: -1, Dallas: -1, Denver: -1, Charlotte: -1, Philadelphia: -1 },
  public: { "Washington, DC": 2, "New York City": 1, Houston: -1, Dallas: -1, Charlotte: -1, Miami: -1 },
};

// Score multiplier per level. Lower = a higher bar.
const FACTOR: Record<Level, number> = LOCATION_FACTOR;
const LABEL: Record<Level, string> = { 2: "Top hub", 1: "Hub", 0: "Typical", "-1": "Thin market" };

export type LocationBar = { city: string; level: Level; factor: number; label: string; points: number };

// The move for this industry and place, or null when there's none (no location, an unknown city,
// or a typical market). Remote competes with everyone: treated as a hub.
export function locationBar(industryId: string | undefined, location: string | undefined): LocationBar | null {
  const loc = location?.trim();
  if (!loc || !industryId || !LEVELS[industryId]) return null;
  const remote = /^remote$/i.test(loc);
  const city = remote ? "Remote" : cityFor(loc);
  if (!city) return null;
  const level: Level = remote ? 1 : (LEVELS[industryId][city] ?? 0);
  if (!level) return null;
  return { city, level, factor: FACTOR[level], label: LABEL[level], points: 0 };
}

// Applies the bar to a 0-100 overall score. Returns the new score; bar.points is the change.
export function applyLocation(score: number, bar: LocationBar | null): number {
  if (!bar) return score;
  const next = Math.max(0, Math.min(100, Math.round(score * bar.factor)));
  bar.points = next - score;
  return next;
}
