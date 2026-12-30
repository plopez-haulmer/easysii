import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // `next dev` would otherwise write an AGENTS.md into the app.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Server Actions receive the password of the SII: Next.js must not print their arguments.
  logging: { serverFunctions: false },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Not `no-referrer`: with it a form POST carries `Origin: null`, and POST /logout refuses our own button.
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
