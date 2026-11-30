import type { NextConfig } from "next";
import path from "node:path";

// There's a stray package-lock.json in the home folder; pin the root to this project.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  turbopack: { root },
};

export default nextConfig;
