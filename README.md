# Signal Check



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

LinkedIn rule checks look at the headline, the top of About, first-person voice, numbers, skills and your URL. Paste the whole profile page (Cmd+A, Cmd+C) and the server also reads connections, Featured, recommendations, how recently you posted, and Open to Work (which counts against you). Nothing to fill in. Photo and banner never show up in text, so they aren't graded. LinkedIn reports also give 3 headline options, a new About opening, and a grid of search terms showing where each one appears on your profile.

You get rewrites for your weakest lines (with `[blanks]` for numbers only you know), a list of lines to delete, a section-by-section fix, and a short list of things to go do for that job. Change the job and press "Re-run the plan for this job" to get a new plan without regrading everything.

Grades are on an absolute scale: 100 is an extremely strong but realistic real-life candidate for the job. Every report ends with a separate benchmark: a top-10% peer at the same point as the person graded (year in school or years out, major, school and dated experience, all read from their text) going for the same job, and what that peer has done by now. The grade never moves with the benchmark. Ben Singer's own resume always scores 100.

The target is picked in three steps: industry (10 broad ones, with big tech and venture-backed startups split by company stage), then a job function within it, then an optional location. Location only changes the benchmark: a more competitive market (New York for banking, the Bay Area for startups) sets a higher bar. The lists live in `lib/targets.ts`.

## Run it

```bash
cp .env.example .env.local   # add your GEMINI_API_KEY
npm install
npm run dev
```

## How it works

- Next.js 15 App Router, Tailwind v4, shadcn/ui, components from [Watermelon UI](https://ui.watermelon.sh), and Text Shimmer from [Motion Primitives](https://github.com/ibelick/motion-primitives) (MIT). Copy button (motion.dev) and score count-up (unlumen) adapted from [21st.dev](https://21st.dev). Visual design follows a "graded paper" concept.
- `app/api/grade/route.ts` calls Gemini (it tries the two lite models at once and keeps the faster answer, then falls back to `gemini-3.5-flash` when one is overloaded; set `GEMINI_MODEL` to force one) with a JSON schema, so the response always has the same shape. The key stays on the server.
- `lib/pillars.ts` holds each tab's pillars and weights. `lib/prompts.ts` holds the two rubrics (resume and LinkedIn). `lib/checks.ts` runs the rule checks, and `lib/linkedin.ts` splits LinkedIn text (copied page or Save-to-PDF) into headline, About, experience and skills. `lib/voice.ts` holds the writing rules, taken from Ben Singer's own style guide. Each run picks a random angle so no two reports read the same.
- PDFs go to Gemini as files. Word files turn into text in the browser with mammoth.
- Nothing is stored. There's a basic rate limit of 8 runs per minute per IP.
