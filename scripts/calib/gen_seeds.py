#!/usr/bin/env python3
"""Draw N random personas from the app's real industry/job lists. Usage: gen_seeds.py <set> <prefix> <n> [seed]
Writes seeds_<set>/<id>.txt and <set>.json (cases; bands/raters added later)."""
import json, os, random, re, sys
st, prefix, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
seed = int(sys.argv[4]) if len(sys.argv) > 4 else random.randrange(10**6)
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, "../../lib/targets.ts")).read()
tech = re.search(r"const TECH_JOBS = \[(.*?)\];", src, re.S).group(1)
techjobs = re.findall(r'"([^"]+)"', tech) + ["HR"]
inds = []
for m in re.finditer(r'id: "(\w+)",\s*label: "[^"]+",\s*phrase: "([^"]+)",\s*jobs: (TECH_JOBS|\[(.*?)\])', src, re.S):
    jobs = techjobs if m.group(3) == "TECH_JOBS" else re.findall(r'"([^"]+)"', m.group(4)) + (["HR"] if "HR_JOB" in m.group(4) else [])
    inds.append((m.group(1), m.group(2), jobs))
r = random.Random(seed)
stages = ["college junior with 1-2 internships", "new grad, 0-1 years", "2-3 years in", "4-6 years in, mid-level", "7-10 years in, senior", "12+ years, director or VP level", "career changer moving into this field from an unrelated one", "returning after a career gap (state the real dates)"]
quality = ["polished and quantified, strong employers", "decent content but weak writing: vague bullets, few numbers", "sparse: short or empty About, one-line descriptions, little detail", "strong real experience but undersold: modest headline, no numbers", "buzzword-heavy and inflated, little proof", "messy: outdated headline, typos, mismatched to the target", "average and honest, mid-tier employers, a few numbers", "elite: top employers, senior scope or a standout public win"]
fit = ["clearly aimed at the target job", "adjacent to the target job (related function)", "mostly unrelated to the target job"]
os.makedirs(os.path.join(here, f"seeds_{st}"), exist_ok=True)
cases = []
for i in range(n):
    ind = r.choice(inds); job = r.choice(ind[2])
    c = dict(id=f"{prefix}{i+1:02d}", industry=ind[0], phrase=ind[1], job=job, stage=r.choice(stages), quality=r.choice(quality), fit=r.choice(fit), sparse=r.random() < 0.4)
    cases.append(c)
    open(os.path.join(here, f"seeds_{st}", c["id"] + ".txt"), "w").write(
        f"Fictional person. Target: {job} at {ind[1]}. Written like a REAL scraped LinkedIn page. Career stage: {c['stage']}. Profile quality: {c['quality']}. Experience is {c['fit']}. "
        + ("Many sections are missing (no About, no Featured, few skills). " if c["sparse"] else "")
        + "Today is December 2026: all dates must be consistent with that. Make it a believable, specific, ordinary person, not a caricature. US-based.\n")
json.dump(dict(seed=seed, profiles=f"profiles_{st}", cases=cases), open(os.path.join(here, f"{st}.json"), "w"), indent=1)
print("seed", seed)
for c in cases: print(c["id"], c["industry"], "|", c["job"], "|", c["stage"], "|", c["quality"], "|", c["fit"], "| sparse" if c["sparse"] else "")
