# Signal Check

A resume and LinkedIn grader Ben built for his friend Sam.

Paste a resume or LinkedIn profile (or drop a PDF or .docx), type the job you want, and it scores you 0-100 on three things:

- **Signal**: would a recruiter stop on this line? Numbers and wins count.
- **Agency**: things you started that nobody assigned you.
- **Ownership**: outcomes you answered for. "Assisted with" costs points.

You get rewrites for your weakest lines (with `[blanks]` for numbers only you know), a list of lines to delete, a section-by-section fix, and a short list of things to go do for that job. Change the job and press "Re-run the plan for this job" to get a new plan without regrading everything.

Every report ends with a benchmark: the top hire for that job vs you, plus how Ben beats both. Ben's own resume always scores 100.

## Run it

```bash
cp .env.example .env.local   # add your GEMINI_API_KEY
npm install
npm run dev
```

## How it works

- Next.js 15 App Router, Tailwind v4, shadcn/ui, and components from [Watermelon UI](https://ui.watermelon.sh). Visual design follows a "graded paper" concept, built with the anthropics/skills frontend-design and ui-ux-pro-max skills.
- `app/api/grade/route.ts` calls Gemini (it tries the two lite models at once and keeps the faster answer, then falls back to `gemini-3.5-flash` when one is overloaded; set `GEMINI_MODEL` to force one) with a JSON schema, so the response always has the same shape. The key stays on the server.
- `lib/prompts.ts` holds the rubric. `lib/voice.ts` holds the writing rules, taken from Ben's own style guide. Each run picks a random angle so no two reports read the same.
- PDFs go to Gemini as files. Word files turn into text in the browser with mammoth.
- Nothing is stored. There's a basic rate limit of 8 runs per minute per IP.
