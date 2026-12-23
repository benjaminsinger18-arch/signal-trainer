// Scroll to an element by id; instant when the visitor asked for less motion.
export function jumpTo(id: string, block: ScrollLogicalPosition = "start") {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block });
}
