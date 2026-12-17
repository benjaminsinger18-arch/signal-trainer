"use client";

import { useEffect, useState } from "react";

// Shown while the grader is being calibrated (scripts/calib/banner.sh flips public/status.json):
// test runs share the grading quota, so live grades can be slow or fail for a while.
export function StatusBanner() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () =>
      fetch("/status.json", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => setOn(Boolean(s?.calibrating)))
        .catch(() => {});
    check();
    const t = setInterval(check, 60_000);
    return () => clearInterval(t);
  }, []);
  if (!on) return null;
  return (
    <div role="status" className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      Calibrating in progress. Grading may be slow or unavailable for a bit.
    </div>
  );
}
