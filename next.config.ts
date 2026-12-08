import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Don't auto-generate AGENTS.md (notes for AI coding assistants) on `next dev`.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
