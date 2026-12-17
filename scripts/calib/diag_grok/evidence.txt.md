Flash-lite puts findability, hook, story, and credibility in the 90s whenever a profile is complete and on-title. Those four are 64 of the 90 weight points, so proof cannot pull a mediocre page down. Dollar figures keep proof in the 80s. `placeableProof` came back true for Halden & Crowe, Vesperlane, Calder & Birch, and LearnStream, so the 91 cap never ran. `stageFactor` removes about 1% at 2 years and 5% at 8 years, and checks then add up to 3. The same cut applied to v01, already cohort-scored at 96–100, turns a 98 into an 85. v02’s proof is an honest 60, but credibility stays 90, and 16% off a 69 is 11 points.

Math below: `(20F+22H+26P+12C+10S)/90`, then `× stageFactor`. Each change stacks. The 8–9 year elite PM stays on one 6% cut and lands at 90. `yearsOut` 0 never enters these rules.

1. `knownEmployer`, overriding `placeableProof`.

Question: "True only if you already know the current employer's name as a national or global firm. False for regional, middle-market, a school district, a self-named company, or any name you are not sure of. Dollar figures, headcount, and user counts do not count. A known school does not count."

Escape `ownPublicProof`: "True only if he founded a product with 10,000+ users, or has a named national award, or a public audience of 100,000+ that is his rather than his employer's."

When `yearsOut ≥ 1` and both are false: findability = min(F, 88), credibility = min(C, 62), proof = min(P, 88), check move = min(move, 0).

e03: 91/82/85/90/90 → 88/82/85/62/90, move +2.3→0. 88→81 (raters 74.5).
e02: proof 94→88, credibility 90→62, findability 91→88. 92→83 (raters 82).
v04: 96/95/90/95/95 → 88/95/88/62/95. 81→74 (raters 71.5).
v02: credibility 90→62. 58→55 (raters 46.5).
career_changer: 93/94/90/90/95 → 88/94/88/62/95. 90→82 (raters 58).
v01 is a known firm. Stays 85.

Risk: a real before-and-after at a firm the model does not know loses famous-logo credibility. That is the e02 case (92→83). A famous person at a stealth name is spared only when `ownPublicProof` is true.

2. `causedChange`, plus the weak-phrase list already in code.

Question: "True only if a role in the last 3 years states a change he caused: from A to B, or a verb of change with a number (grew, cut, raised, shipped, increased, decreased). False if every figure is the size of a deal, budget, book, team, audience, or footprint, and false if there is no figure."

When false and `yearsOut ≥ 1`: proof = min(P, 74). When that is false, `yearsOut < 15`, and the experience text hits the existing weak-phrase or buzzword list: grade −= 4 after stage.

e03: "responsible for" and deal sizes. Proof 85→74, then −4. 81→74 (raters 74.5).
e02: 58%→71% is a caused change. Stays 83 (raters 82).
v04: budgets and impressions. Proof 88→74. 74→70 (raters 71.5).
v02: proof is already 60, and year 27 skips the −4. Stays 55.
career_changer: "cut cycle time by 15%" counts. Stays 82.

Risk: long regional scope with no before-and-after (v04) lands about 1 point under the raters. One real from-to keeps proof high.

3. `newToFunction`.

Question: "True if the earliest job title that is this target function started less than 18 months before TODAY. A fellowship, bootcamp, or the prior career does not count."

When true and `yearsOut ≥ 6`, unless `knownEmployer` and proof ≥ 92: grade = min(grade, 62).

career_changer: Associate PM since Jan 2026, 8 years out, unknown firm. 82→62 (raters 58).
e03: analyst since Dec 2024. Stays 74.
e02: PM since Dec 2022. Stays 83.
v02 and v04 have held the title for years. Stay 55 and 70.

Risk: a late switcher with a real shipped result floors at 62. A known-firm profile with proof ≥ 92 does not. If the model treats the old career as the target title, the cap never fires.

4. A second stage cut when proof never left the typical band, and a floor when every pillar has hit the ceiling.

When proof ≤ 70 and `yearsOut ≥ 15`: multiply the grade by `stageFactor(years)` again.
When every pillar is ≥ 96 and `yearsOut ≥ 20`: grade = max(grade, pillarAverage × (1 − 0.09 × min(years, 25) / 25)).

v02: 55 × 0.84 → 46 (raters 46.5).
v01: 98.5 × (1 − 0.09 × 22/25) = 91. 85→91 (raters 90.5).
e03, e02, and career_changer sit outside both rules. They stay 74, 83, and 62.
v03 is 19 years, so the floor leaves 86. The anchor profile’s findability is 90, so the floor leaves 90.

Risk: any other 20-year profile saturated at 96+ is lifted to about 90. A 15-year profile with proof at 70 takes a second cut of about 10%.
