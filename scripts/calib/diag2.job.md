---
timeout: 500
---
You are calibrating "Signal Trainer", an LLM LinkedIn grader. Stdin: the score math, the rules shipped last round, results for 44 profiles (grade vs blind-rater average, years out of school, years in the target function, the model's yes/no flags), and four profiles that still grade too high: b09 (+16), r10 (+16), b10 (+10), r06 (+12). All are 1-5 years out of school with under 2 years in the target function. Also larper (-12) and r04 (-10) are low.
Owner's anchor (keep it): elite ~8-year PM at a top tech firm = 90; students with strong internships ~85, never punished for only internships; difficulty grows slowly with years, peaking at ~25.
Propose at most 3 changes, enforced in code from data the system already has (years out, years in function, flags, pillar scores, fit score), most valuable first. For each: exact formula, worked before -> after numbers on every profile it touches in the table (show it leaves profiles that are within 8 alone, or say which it moves), and the risk. Under 500 words, plain text, no preamble.
