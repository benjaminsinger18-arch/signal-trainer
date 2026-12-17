---
timeout: 300
workers: 1
---
You are an expert in recruiting and in calibrating LLM-based graders. Stdin holds the LinkedIn scoring rubric of "Signal Trainer" (an app that grades LinkedIn profiles 0-100 against a top-10% applicant for a target job), how the final score is computed, and today's calibration results.
Problem: on batch2 (synthetic, number-heavy profiles), 8/10 scored ABOVE the expected band, while two other sets are almost all in band. Decide first: is the grader too generous on number-heavy senior profiles at unknown employers, or were the batch2 bands likely too low? Give your reasoning in 3 bullets.
Then propose at most 5 concrete rubric changes, most valuable first. For each: (1) the exact sentence to add or replace in the rubric, (2) which profiles it would move and roughly how many points, (3) the risk that it breaks set16/random10 (which are in band now). Never propose anything that makes scores change between identical runs. Plain text, under 600 words. No preamble.
