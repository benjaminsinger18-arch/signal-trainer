# Next up (written 2026-12-10)

State: main c2d298a and redesign (ea7ee8f + redeploy) are both live on Vercel and green. Work log: vault `Projects/Signal Trainer.md` ("Done 2026-12-10").

Open items:
1. Pillar fixes: when the model leaves a pillar under 90 with no fix, the server borrows one from Start here, a section or a rewrite (route.ts, "Under 90 always comes with a change"). Make the model write a real fix instead.
2. LinkedIn certifications (Licenses & certifications) aren't scanned for skills: "AWS" shows as missing when it's listed there (lib/linkedin.ts keywordCoverage).
3. The QA pass (scratchpad qa/run.mjs + an.mjs) stopped early on the Claude usage limit. Rerun it one request at a time (free Gemini allows 15 requests a minute). Its checker flags "growth" and some numbers wrongly; review hits by hand.
4. Redesign: at 2xl the header's left margin column is empty. Consider putting the rank there.
5. Every change: test locally (`source ~/.zshrc; npx next dev -p 3457`), check in the browser plus a 390px iframe, run `next build`, push main, merge into redesign, confirm both Vercel deploys, log in the vault.
