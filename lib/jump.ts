// Scroll to an element by id; instant when the visitor asked for less motion.
export function jumpTo(id: string, block: ScrollLogicalPosition = "start") {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block });
  // The keyboard goes along: the next Tab starts inside what was jumped to.
  if (!el.matches("a, button, input, textarea, select")) {
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
}
