// What's on screen, kept for a refresh. sessionStorage on purpose: it goes when the tab closes,
// so a resume is never left behind on a shared computer.
const KEY = "st-session";
const DONE = "st-done";
// A result from an older grader is not shown again (see history.ts).
const GRADER = process.env.NEXT_PUBLIC_GRADER ?? "dev";

type Tab = { grade: unknown; file: { pdfBase64?: string } | null; screenshot: unknown };

export function saveSession<S extends { tabs: Partial<Record<string, Tab>> }>(s: S) {
  const put = (v: S) => sessionStorage.setItem(KEY, JSON.stringify({ grader: GRADER, s: v }));
  try {
    put(s);
  } catch {
    // Over the storage limit: a PDF or screenshot is the big part. Keep the results without it.
    try {
      const tabs = Object.fromEntries(
        Object.entries(s.tabs).map(([k, t]) => [k, t && { ...t, file: t.file?.pdfBase64 ? null : t.file, screenshot: null }])
      );
      put({ ...s, tabs });
    } catch {
      // Never leave an older profile there to come back in place of this one.
      try {
        sessionStorage.removeItem(KEY);
      } catch {}
    }
  }
}

export function loadSession<S extends { tabs: Partial<Record<string, Tab>> }>(): S | null {
  try {
    const { grader, s } = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { grader: string; s: S };
    if (grader !== GRADER) Object.values(s.tabs).forEach((t) => t && (t.grade = null));
    return s;
  } catch {
    return null;
  }
}

// Fixes ticked Done, by their new text.
export function loadDone(): string[] {
  try {
    const d = JSON.parse(sessionStorage.getItem(DONE) ?? "[]");
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}
export function saveDone(d: Iterable<string>) {
  try {
    sessionStorage.setItem(DONE, JSON.stringify([...d].slice(-60)));
  } catch {}
}
