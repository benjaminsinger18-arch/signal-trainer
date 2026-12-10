# Next up (written 2026-12-10, evening)

State: main 3acfbaf and redesign fee37c0 are live on Vercel and green. Work log: vault `Projects/Signal Trainer.md` ("2026-12-10 (afternoon): grader fix pass").

Calibration kit: `scripts/calib/` — 13 fictional LinkedIn profiles with target bands. Run `source ~/.zshrc; npx next dev -p 3457`, then `node scripts/calib/run.mjs http://localhost:3457 [name]`. Last full run: 12/13 in band. Rerun it after every grader change. Free Gemini allows ~15 requests a minute, so run it alone.

Open items:
1. Re-grade the real profiles the user flagged (creator PM, creative "Reece", "Joshua", the lazy one-role profile) through the bookmarklet and confirm: strong ones 85+, lazy one ~35. LinkedIn blocks server fetches, so only the user's browser can load them.
2. Le Chat link (`chat.mistral.ai/chat?q=`) is undocumented: click it once and confirm the prompt lands in the box.
3. Honesty filter misses embellished awards (a rewrite turned "a Cannes Lions" into "Cannes Lions Grand Prix"). Extend CLAIMS/inventsClaim to award names and tiers.
4. Career-changer profile scores 88-89 vs a guessed band of 76-87; decide whether 1 year in an APM role should cap lower.
5. Pillar fixes: when the model leaves a pillar under 90 with no fix, the server borrows one (route.ts). Make the model write a real fix.
6. LinkedIn certifications aren't scanned for skills (lib/linkedin.ts keywordCoverage).
7. Every change: test locally, browser + 390px iframe, `next build`, push main, merge into redesign, confirm both deploys, log in the vault.
