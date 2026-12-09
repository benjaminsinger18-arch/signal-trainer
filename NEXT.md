# Next up (from Ben's notes, 2026-12-08, for 2026-12-09)

Read this first. Do every item; tick them off here (or delete this file) when shipped. Usual rules apply (CLAUDE.md): push main, merge into `redesign`, test end to end in the browser, check the deploy, log in the Obsidian note `Projects/Signal Trainer.md`.

## ✅ 1. Target fit must move the grade (BIG, started, nothing shipped)
Recruiters want a resume/LinkedIn tailored to one industry and job. A strong but irrelevant profile must be knocked down hard.

Baseline on live (2026-12-08, `scripts/fit-test/run.mjs`):
- SWE resume: Backend 74, Investment Banking 63, Design 69
- IB resume: Investment Banking 82, Backend Engineering 68
- Marketer LinkedIn: Brand & Marketing 91, Supply Chain 85 (fit 45!), Backend 48

Causes:
1. `targetFit.score` comes from the plan pass (temperature 0.8) and never feeds `overall`.
2. Changing the target runs `focus: "target"` (plan + benchmark only), so the pillars and grade never re-score.

Planned fix:
- New part `fit` (lib/schema.ts `Part`, `partsFor` for both `full` and `target`): `{ fit: { score 0-100 int, why max 12 words } }`, temperature 0, seed 7, prompt = target block + profile text. Rubric: 90-100 aimed at this exact job; 75-89 same function, not tailored; 50-74 adjacent function; 25-49 different function; 0-24 unrelated. Judge fit only, not quality.
- `overall = round(raw × factor)`: factor 1 at fit ≥ 90, minus 1.2% per point below, floor 0.35. Put `fitFactor` and `letter` in lib/pillars.ts (shared by server and client). Return `overall.raw` and `fit`; set `targetFit.score = fit.score`.
- On retarget the client recomputes `overall` from `overall.raw` and the new fit.
- Show a "Fit" row with the results bars and in "How it's graded".
- Test: `node scripts/fit-test/run.mjs <baseUrl>` (fictional profiles). Matched targets should stay about where they are; mismatched ones should drop a lot (strong profile at fit 45 → about half).

## ✅ 2. Remove "Re-aim"
Changing the target or job re-grades automatically. No re-aim button.

## ✅ 3. Sharper niches + location
- Still too general: dig into specific industry/job niches so the grading is specific to each one.
- Grade slightly differently by location. Research which industries are more competitive in which areas (e.g. finance in NYC, tech in the Bay Area) and use it.

## ✅ 4. Wifi signal: blue, like a computer's wifi icon
- Reference: the macOS menu-bar wifi icon: a white wifi symbol on a solid blue circle. Blue and white.
- Make the signal blue, both on the results and in the tab icon (app/icon.svg, app/apple-icon.png): strong blue at the top, fading to weak blue at the bottom.
- The signal fades in vibrancy as the score gets weaker.
- Color by score in 5 bands of 20, like a stoplight from green to red (not just green and red).

## ✅ 5. Ranking quips
- Overall ranking names in signal (wifi/data) language: high signal = A range, "getting strong" = B range, and so on.
- 10 fun quips, one per band (e.g. the worst: "might as well be on Mars"; 20-30: "you're not camping"). Use a dedicated creative sub-agent just to come up with the 10 quips.

## ✅ 6. Results header layout
- Quip on top of the signal, and bigger.
- Under the signal: letter grade bottom left, number score bottom right, evenly spaced, the same size as each other. The score is larger than it is now.

## ✅ 7. "How it's graded" donut
- "Pillars 80%" doesn't add up for readers. Drop the Pillars/Checks headers; list every item so they visibly sum to 100%.
- Give checks their own color scheme: at least 10 slightly different colors. The current check greens are too close to Hook's teal.
