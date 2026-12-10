# Next up (updated 2026-12-10, night)

State: main 3acfbaf and redesign fee37c0 are live on Vercel and green. Work log: vault `Projects/Signal Trainer.md` ("2026-12-10 (afternoon): grader fix pass").

Calibration kit: `scripts/calib/` — 13 fictional LinkedIn profiles with target bands. Run `source ~/.zshrc; npx next dev -p 3457`, then `node scripts/calib/run.mjs http://localhost:3457 [name]`. Last full run: 12/13 in band. Rerun it after every grader change. Free Gemini allows ~15 requests a minute, so run it alone.

Open items:
1. Branch `grader-tune` (7f2becd, not merged): rubric puts thin recent grads in the neglected band and counts student founders as standout. Run after the Gemini free quota resets (midnight Pacific): `git checkout grader-tune`, dev server, `node scripts/calib/run.mjs http://localhost:3457`. It now has 15 profiles, including student_founder (want 84-95) and thin_recent_grad (want 25-40). If they're all in band, merge into main and redesign. Then re-grade the real profiles with the bookmarklet: Joshua was 76 (want 85+) and Raul was 44 (want ~35).
2. Real profiles on the live grader (12/10): creator PM 88 (was D), Reece 84 (was D), Joshua 76 (was F), Raul 44.
3. Career-changer profile scores 88-90 vs a guessed band of 76-87; decide whether 1 year in an APM role should cap lower.
4. Pillar fixes: when the model leaves a pillar under 90 with no fix, the server borrows one (route.ts). Make the model write a real fix.
5. LinkedIn certifications aren't scanned for skills (lib/linkedin.ts keywordCoverage).
6. Every change: test locally, browser + 390px iframe, `next build`, push main, merge into redesign, confirm both deploys, log in the vault.

Done 12/10 night: Le Chat `?q=` confirmed to prefill (not auto-send). Award-tier honesty filter (d94d9d5). Caches keyed to a hash of the grading code (next.config.ts), not the deploy (a7cb143).
