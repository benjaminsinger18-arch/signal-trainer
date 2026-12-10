# Next up: handoff for the other PC (written 2026-12-10, night)

Read this first, then do the steps in order. Work log: vault `Projects/Signal Trainer.md` (12/10 afternoon + night entries).

## State
- Live on Vercel and green: `main` afbd1c9 (or later), `redesign` (has all of main).
- `grader-tune` (7f2becd): a rubric tweak, NOT merged. It still needs testing, which is step 2.
- The 12/10 Mac session stopped because the Gemini free daily quota ran out (429 "exceeded your current quota"). It resets at midnight Pacific. Never switch to a paid tier.

## Step 1: set up
```powershell
cd <your signal-trainer clone>
git fetch
git checkout main
git pull
npm ci
```
- `.env.local` must have `GEMINI_API_KEY=` (see `.env.example`). Use the free key only.

## Step 2: test `grader-tune` with the calibration kit
```powershell
git checkout grader-tune
npx next dev -p 3457
# second terminal:
node scripts/calib/run.mjs http://localhost:3457
```
- There are 15 fictional LinkedIn profiles in `scripts/calib/profiles/`, each with a wanted score band. The runner prints OK/MISS per profile.
- Run it alone: the free tier allows about 15 requests a minute. If you get 503s, wait a minute and rerun only the misses: `node scripts/calib/run.mjs http://localhost:3457 <name>`.
- Must be in band:
  - `student_founder` 84-95. Stands in for the real "Joshua" profile: student founder and Harvard guest lecturer, was 76.
  - `thin_recent_grad` 25-40. Stands in for "Raul": one 2024 internship, no About, was 44.
  - Everything else must stay in band.
  - `career_changer` scoring 88-90 is a known small miss and is OK.
- All in band: merge into main (`git checkout main; git merge grader-tune; git push`), then merge main into redesign and push.
- Something out of band: tune `lib/prompts.ts` (LINKEDIN_RUBRIC score bands) and rerun. Don't merge until it passes.

## Step 3: check the real profiles (after merging)
- Live site, LinkedIn tab, "Grade my LinkedIn" bookmark (drag the current one, v6). Open each profile and click the bookmark:
  - linkedin.com/in/avnibarman: was 88, should stay 85+.
  - linkedin.com/in/vaness-reece-gardner: was 84, should stay 85-ish or higher.
  - linkedin.com/in/joshuabell11: was 76, want 85+.
  - linkedin.com/in/rauldana: was 44, want ~35.

## Step 4: ship checklist (every change)
- `npx next build` passes.
- Check in the browser, plus a 390px iframe for mobile.
- Push main and merge into redesign.
- Confirm both Vercel deploys succeed and check the live site.
- Log what you did in the vault.

## Background (what changed 12/10, so nothing gets undone)
- **LinkedIn grader is holistic:**
  - Real achievement > recency > substance vs larping > effort.
  - Creative headlines and story-led About openers are fine.
  - Niche keywords are a minor factor.
  - The server tells the AI whether there's a current role (`lib/recency.ts`).
- **Scoring:**
  - Fit multiplier is softer: full credit at fit 80+, −0.3% per point below, floor ×0.85.
  - Rule checks are 10% of a LinkedIn grade (20% for resumes).
  - Keyword coverage is 10% of Findability.
- **Caches:** keyed to a hash of the grading code (`next.config.ts`), not the deploy. UI-only deploys keep saved grades; grader changes reset them and old target guesses.
- **Quote wall:** shows only lines 85+ (good) or under 66 (bad). Bad lines come only from lines the grader rated below the bar (`lib/marks.ts`). This is a hard rule.
- **Honesty filter:** blocks invented results, tools and award tiers (Grand Prix, gold, winner...).
- **UI:**
  - One column: score card on top, "Fix it with AI" after Start here.
  - 6 chat apps including Le Chat (its `?q=` prefills without sending).
  - Colored coding-agent tabs.
  - Wifi meter bars follow the rank names.
  - Score shown as a whole number.

## Still open after the above
1. Pillar fixes: when the model leaves a pillar under 90 with no fix, the server borrows one (route.ts). Make the model write a real fix.
2. LinkedIn certifications aren't scanned for skills (`lib/linkedin.ts` keywordCoverage).
