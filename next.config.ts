import type { NextConfig } from "next";
import path from "node:path";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";

// There's a stray package-lock.json in the home folder; pin the root to this project.
const root = path.resolve(__dirname);

// Saved grades and target guesses are keyed to the GRADING code, not the deploy: a UI-only deploy
// keeps them (same profile + same target = same grade), a change to how grading works resets them.
// Files that only shape the page (colors, quips, the AI hand-off prompt, browser storage) don't count.
const UI_ONLY = new Set(["ink.ts", "quips.ts", "ai-prompt.ts", "clear.ts", "history.ts", "session.ts", "utils.ts", "layout.ts", "bookmarklet.ts", "jump.ts", "mismatch.ts", "one-fix.ts"]);
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}
const graderFiles = [...files(path.join(root, "app/api")), ...files(path.join(root, "lib")), ...files(path.join(root, "data"))]
  .filter((p) => /\.(ts|json)$/.test(p) && !UI_ONLY.has(path.basename(p)))
  .sort();
const hash = createHash("sha256");
for (const p of graderFiles) hash.update(path.relative(root, p)).update(readFileSync(p));
const GRADER = hash.digest("hex").slice(0, 12);

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  turbopack: { root },
  env: { NEXT_PUBLIC_GRADER: GRADER },
};

export default nextConfig;
