import type { NextConfig } from "next";
import path from "node:path";

// There's a stray package-lock.json in the home folder; pin the root to this project.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  turbopack: { root },
  // Each deploy is a new grader: saved grades are keyed to it (lib/history.ts).
  env: { NEXT_PUBLIC_GRADER: process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? Date.now().toString(36) },
};

export default nextConfig;
