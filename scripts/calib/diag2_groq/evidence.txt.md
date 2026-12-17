**Proposed calibration tweaks (max 3, applied in the order shown)**  

| # | Change (formula) | When it fires | What it does |
|---|------------------|---------------|--------------|
| A | **New‑to‑function penalty**<br>`G ← G – 8  if  (yearsOut ≤ 5) ∧ (yearsInFunc < 2) ∧ flag contains N` | Profiles that are *recent grads* (≤5 y out of school), have < 2 y in the target function **and** have no known employer / own public proof (flag N). | Subtracts a flat 8 points – the biggest single source of the +16/+10 over‑grades for b09, r10, b10 (and also tempers avg_new_grad, career_changer). |
| B | **Fit‑ratio discount**<br>`if (yearsOut > 0) and (yearsInFunc/yearsOut < 0.5) then G ← round(0.9 × G)` | Any profile whose time‑in‑function is less than half of the time since graduation. | Reduces the