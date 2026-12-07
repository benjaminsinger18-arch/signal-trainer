# Signal Trainer



Paste a resume or LinkedIn profile (or drop a PDF or .docx), type the job you want, and it scores you 0-100 on three things:

- **Signal**: would a recruiter stop on this line? Numbers and wins count.
- **Agency**: things you started that nobody assigned you.
- **Ownership**: outcomes you answered for. "Assisted with" costs points.

That's the resume tab. The **LinkedIn tab is graded differently**, because recruiters search LinkedIn and most visitors only read the top of it:

- **Findability**: the words a recruiter types for your target, in your headline, About, job titles and skills.
- **Hook**: your headline and the first ~265 characters of About, the part shown before "see more".
- **Proof**: experience written as results, things you started and owned.
- **Credibility**: proof from other people. Employers, schools, honors, recommendations.
- **Story**: everything points at one target, and About sounds like you.

LinkedIn rule checks look at the headline, the top of About, first-person voice, numbers, skills and your URL. Paste the whole profile page (Cmd+A, Cmd+C) and the server also reads connections, Featured, recommendations, how recently you posted, and Open to Work (which counts against you). Nothing to fill in. Photo and banner are rated by AI from the images the bookmarklet grabs or a screenshot you add; with neither, they're left out and the other checks scale up. LinkedIn reports also give 3 headline options, a new About opening, and a grid of search terms showing where each one appears on your profile.

You get rewrites for your weakest lines (with `[blanks]` for numbers only you know), a list of lines to delete, a section-by-section fix, and a short list of things to go do for that job. Change the job and press "Re-run the plan for this job" to get a new plan without regrading everything.

Grades are on an absolute scale: 100 is an extremely strong but realistic real-life candidate for the job. Every report ends with a separate benchmark: a top-10% peer at the same point as the person graded (year in school or years out, major, school and dated experience, all read from their text) going for the same job, and what that peer has done by now. Where a study covers the job, the benchmark is built from real numbers on who got it (see Data sources) and cites them. The grade never moves with the benchmark.

The target is picked in three steps: industry (10 broad ones, with big tech and venture-backed startups split by company stage), then a job function within it, then an optional location. Location only changes the benchmark: a more competitive market sets a higher bar, from BLS data (see Data sources). The lists live in `lib/targets.ts`.

## Find your fit

A separate tool, opened from the dashed "Find your fit" button beside "How it's graded". Someone answers what they want from work: age range, education, field, city and whether they'd move, salary goal, preferred cities, kinds of work they enjoy, six work-style sliders (fast vs careful, guidance vs autonomy, flat vs hierarchy, team vs solo, stability vs risk, balanced vs all-in hours) and what drives them. At least 3 answers. It suggests a best-fit industry, job and city plus 2 runners-up, each with a fit %, reasons tied to the answers and an honest tradeoff, picked only from the ranker's own lists (`lib/targets.ts`) and checked on the server. No gender, race or similar questions; age never rules anything out. Answers stay in the browser tab (sessionStorage) and go only to `/api/fit` (`lib/fit.ts`); they're never stored or logged, and nothing here touches a grade.

## Data sources

All free and public. Nothing is fetched while grading; the build scripts write JSON that's committed.

- **Who got the job** (`lib/benchmarks.ts`): Extern's analyses of public LinkedIn profiles of 2024–26 summer interns at top firms, at offer time: [investment banking](https://www.extern.com/post/investment-banking-intern-profile-analysis) (756 profiles, 16 banks), [software engineering](https://www.extern.com/post/swe-intern-profile-analysis) (403), and [consulting, Big 4 and data science](https://www.extern.com/post/intern-profile-analysis). Covered picks get these facts in the benchmark prompt, a cited line on the page, and a field shift of about 3 points per prior internship hires had above or below 2 (consulting +4, Big 4 −1). Other jobs work as before, with no citation.
- **How competitive a city is** (`lib/markets.ts`, `data/oews-metros.json`): U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics, May 2025, through the free BLS Public Data API. For each job's occupation codes, a city's strength is its location quotient × √(its share of U.S. jobs of that kind). Tier 1 (+4): at least half the top city's strength and a location quotient of 1.3+. Tier 3 (−5): under a quarter, or less concentrated than the U.S. Remote counts as tier 1. A city with no data gets no shift. Rebuild: `node scripts/build-markets.mjs` (about 20 of the 25 free daily requests). BLS counts people by occupation, not employer, so management consulting ranks Washington, DC first (government consulting).
- **Search terms** (`lib/onet.ts`, `data/onet-keywords.json`): job titles and in-demand tools from the [O*NET 31.0 Database](https://www.onetcenter.org/database.html) by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under the [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license. The LinkedIn plan pass picks the ones that fit the target; the page marks them. Rebuild: download `db_31_0_csv.zip`, unzip, `node scripts/build-onet.mjs path/to/db_31_0_csv`.
- **Layout and photo**: Ladders' 2018 recruiter eye-tracking study (one-column layouts scan best, which is why two-column PDFs lose Space use points) and LinkedIn's own figures (21× more views, 36× more messages for profiles with a photo, why Photo is 8 points).

## Run it

```bash
cp .env.example .env.local   # add your GEMINI_API_KEY
npm install
npm run dev
```

## How it works

- Next.js 15 App Router, Tailwind v4, shadcn/ui, components from [Watermelon UI](https://ui.watermelon.sh), and Text Shimmer from [Motion Primitives](https://github.com/ibelick/motion-primitives) (MIT). Copy button (motion.dev) and score count-up (unlumen) adapted from [21st.dev](https://21st.dev). Visual design follows a "graded paper" concept.
- `app/api/grade/route.ts` calls Gemini (it tries the two lite models at once and keeps the faster answer, then falls back to `gemini-3.5-flash` when one is overloaded; set `GEMINI_MODEL` to force one) with a JSON schema, so the response always has the same shape. The key stays on the server.
- `lib/pillars.ts` holds each tab's pillars and weights. `lib/prompts.ts` holds the two rubrics (resume and LinkedIn). `lib/checks.ts` runs the rule checks, and `lib/linkedin.ts` splits LinkedIn text (copied page or Save-to-PDF) into headline, About, experience and skills. `lib/voice.ts` holds the writing rules, taken from Ben Singer's own style guide.
- PDFs go to Gemini as files. Word files turn into text in the browser with mammoth.
- Nothing is stored. There's a basic rate limit of 8 runs per minute per IP.
- **Good enough is good enough.** The model rates every current line and every suggestion 0-10 against a written bar (`BAR` in `lib/prompts.ts`). The server keeps any line rated 8 or higher and only shows a suggestion that beats the original by 2 or more (`KEEP_AT` and `MIN_GAIN` in `lib/pillars.ts`). A strong headline is marked Keep instead of getting three sideways rewrites.
- **Rule checks can be overruled.** Judgment checks (Custom URL, Headline, Above the fold, Voice, Buzzwords, Weak phrases) can be disputed by the model, but only by quoting the profile. Counted checks can't be disputed.
- **The target stays the target.** A job picked from the list goes to the model labeled as his exact pick (`targetBlock` in `lib/targets.ts`), so "GTM (Sales, Partnerships, Success)" isn't narrowed to "Sales Representative".
- **Resume sections.** `lib/resume.ts` splits a resume into sections, roles and work bullets. Verb, number and length rules only see Experience, Leadership and Projects bullets. Education, coursework and Skills lines are facts: never flagged and never rewritten. With fewer than 6 readable bullets, the rule-counted share of each pillar shrinks to 0 and the AI grades alone.
- **Real model resumes.** `scripts/build-exemplars.ts` measures public sample resumes from Harvard and Penn career services (structure stats only, no text or names) into `data/resume-exemplars.json`. The Length, Bullet length and Structure checks take their ranges from it, and the grader gets the same picture to judge structure against.
- **Letter grades:** US scale down to 60 (97+ A+, 93 A, 90 A-, 87 B+ … 60 D-), then 10 points per letter: F 50s, G 40s, H 30s, I 20s, J 10s, K under 10. Each with +/-: 52 is F-, 31 is H-.
