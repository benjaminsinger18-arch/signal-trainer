1. Resume Worded (https://resumeworded.com)
2. Jobscan (https://www.jobscan.co)
3. Hemingway Editor (https://hemingwayapp.com)
4. Grammarly Report (https://www.grammarly.com)
5. LinkedIn Profile Optimizer (https://www.linkedin.com)

1. Interactive Pillar Drill-Down
- What to change: Make pillar rows in the score card clickable to auto-scroll directly to their matching "Why" section.
- Where: `components/results.tsx` (Score summary section and `Section` component).
- Why: Resume Worded demonstrates that users want immediate causal links between high-level pillar scores and granular feedback without hunting through long scroll views.
- Effort: M

2. Sticky Mobile Score Header
- What to change: Pin a compact score summary pill at the top of the viewport when scrolling past the hero header on viewports below `lg`.
- Where: `components/results.tsx` and `app/page.tsx`.
- Why: Mobile users lose context of their overall score during deep report reading; persistent visibility reinforces the gamified "graded paper" hook.
- Effort: S

3. Keyword Frequency Badges
- What to change: Add occurrence count indicators (`Nx`) to matched terms in the keyword table.
- Where: `KeywordsSection` in `components/results.tsx`.
- Why: Jobscan proves frequency metrics help candidates distinguish between accidental keyword mentions and substantive domain coverage.
- Effort: S

4. Enhanced Before/After Diff Stacking
- What to change: Wrap rewrite comparisons in a distinct comparison box with clear red-pen strikethrough and pass-green action lines.
- Where: `Change` component in `components/results.tsx`.
- Why: Hemingway Editor shows that visual separation of original flaws versus polished replacements drastically reduces cognitive load during editing.
- Effort: M

5. First-Run Ghost Preview State
- What to change: Display a muted ghost skeleton of graded marks and pillar bars inside the results container before the first analysis runs.
- Where: `app/page.tsx` (Results section container).
- Why: Reduces first-run anxiety and communicates the exact output value proposition before the user commits text.
- Effort: M

6. Actionable Target Fit Gaps
- What to change: Convert static gap checklist items into interactive triggers that highlight related rewrites.
- Where: Target fit section in `components/results.tsx`.
- Why: Grammarly’s priority triage principle teaches that surfacing gaps without immediate remediation paths creates user abandonment.
- Effort: S

7. Mobile Collapsible Input Drawer
- What to change: Replace stacked desktop grid containers on mobile with a compact toggle drawer separating profile text input from job targeting.
- Where: `app/page.tsx` (Main section panel).
- Why: Eliminates excessive vertical scrolling on mobile screens before the user can even trigger the grading action.
- Effort: L

8. Visual Drop Zone for LinkedIn Screenshots
- What to change: Add a dashed drop target with stateful styling for screenshot uploads matching the Field Gray design token.
- Where: `components/photo-input.tsx`.
- Why: Clear visual affordance for image drop zones prevents upload errors and maintains the physical "graded paper" desk metaphor.
- Effort: S
