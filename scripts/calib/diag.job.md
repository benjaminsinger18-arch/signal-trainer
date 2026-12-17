---
timeout: 500
---
You are calibrating "Signal Trainer", an LLM LinkedIn grader (Gemini flash-lite scores five pillars at temperature 0; code turns them into a grade). Stdin has the rubric, the score math, the owner's anchor, and 44 results: grader score, pillar scores and the average of two blind raters.
Diagnose why the grader runs high on average and mediocre profiles (e.g. e03 88 vs 74.5, e02 92 vs 82, v02 58 vs 46.5, v04 81 vs 71.5, career_changer 87 vs 58) and slightly low on the elite veteran v01 (85 vs 90.5), while elite and student profiles mostly match. Note the AI's placeableProof flag let unknown-firm profiles keep pillars above 91.
Propose at most 4 changes, most valuable first. Prefer changes enforced in code (deterministic formulas on pillar scores, years, flags; or new yes/no questions the model answers more reliably) over rubric wording, which flash-lite follows loosely. Keep the owner's anchor (mid-career elite PM = 90; students with strong internships ~85; ramp peaks at ~25 years). For each: the exact formula or question, worked numbers on 4+ of the profiles above (before -> after), and what it risks. Under 700 words, plain text, no preamble.
