import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    agentUpgrade: "security",
  },
  outputFileTracingExcludes: {
    "/*": ["./data/**/*", "./.env*", "./.git/**/*", "./tests/**/*", "./docs/**/*"],
  },
};

export default nextConfig;
