**Diagnosis**

* The grader’s **placeableProof** flag is being set to *true* for any profile that mentions a company name, even when the firm is not a recognized “top‑tier” employer. That lets midsized banks or unknown startups keep every pillar above 91, inflating scores for mediocre profiles (e03 88, e02 92, career_changer 90).  
* The **stage factor** `1‑0.16*min(yearsOut,25)/25` drags senior scores down too far (v01 85 vs 90.5) while barely touching mids‑career grades, contradicting the owner’s anchor that a 22‑yr PM should still be around 90.  
* No penalty is applied for **stagnant recent impact** – a veteran who has only “maintained the routine” still gets full proof/credibility points.  
* **Findability** and **Proof** are too generous for non‑top employers; the rubric mentions “well‑known employers” but the code never reduces the score.

---

## 1. Tighten *placeableProof* – only “top‑tier” firms get the free‑pass

```js
// known top‑tier list (FAANG, Fortune‑100, elite consultancies, leading VC‑backed startups)
const TOP_TIER = new Set([...]);

function isTopEmployer(emp) {
  return TOP_TIER.has(emp) || (emp.employeeCount ?? 0) > 1000;
}

// placeableProof = true only if the profile contains at least one top‑tier employer
placeableProof = profile.experiences.some(e => isTopEmployer(e.company));
```

*Effect* – e03 (middle‑market bank) and e02 (early‑stage startup) now have `placeableProof = false`. The cap of 91 stays, but a **‑5** penalty (see change 2) is also applied, pulling their grades down by ~3–5 points.

| id | before pillars | after pillars* | before grade | after grade |
|----|----------------|----------------|--------------|-------------|
| e03 | 91 / 82 / 85 / 90 / 90 | 86 / 82 / 80 / 90 / 90 | 88 | **≈85** |
| e02 | 91 / 90 / 94 / 90 / 92 | 86 / 90 / 89 / 90 / 92 | 92 | **≈87** |
| career_changer | 93 / 94 / 90 / 90 / 95 | 88 / 94 / 85 / 90 / 95 | 90 | **≈84** |

\*penalties from change 2 are applied together.

**Risk** – a few true “elite‑but‑small” founders could lose a point; the list can be expanded manually.

---

## 2. Employer‑tier penalty on **Findability** and **Proof**

If `isTopEmployer` is false, subtract a flat **5** from those two pillars (after any caps).

```js
if (!isTopEmployer(currentCompany)) {
  pillars.findability = Math.max(0, pillars.findability - 5);
  pillars.proof       = Math.max(0, pillars.proof       - 5);
}
```

*Effect* – already shown in the table above. The penalty also helps keep “unknown regional firms” (v04) from receiving 96‑95 scores when the rest of the profile is modest.

| id | before (find, proof) | after (find, proof) |
|----|----------------------|---------------------|
| v04 | 96 / 90 | **91 / 85** |
| v02 | 74 / 60 | **69 / 55** |

**Risk** – profiles that genuinely have high‑impact results at a small niche firm may be slightly under‑scored; the 5‑point floor is modest enough to keep them in the “strong” band.

---

## 3. Re‑shape the **stage factor** to peak at 25 yr (owner’s anchor)

```js
function stageFactor(years) {
  const y = Math.min(years, 25);
  if (y <= 12) {                     // early‑mid career: gentle decline
    return 1 - 0.08 * y / 12;        // 0 → 0.92 at 12 yr
  }
  // 12‑25 yr: rise back toward 1, peaking ~0.97 at 25 yr
  return 0.92 + 0.05 * (y - 12) / 13; // 0.92 →