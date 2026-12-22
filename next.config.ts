import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Next.js hydrates with inline scripts and layout.tsx has one too, so scripts need 'unsafe-inline'
// unless every page is rendered per request with a nonce. Everything else stays on this origin.
// `next dev` also needs eval and a websocket for hot reloading.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' blob: https://challenges.cloudflare.com${isDev ? " ws: wss:" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // Microphone stays limited to this origin for Planner dictation.
    value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 90],
  },
  poweredByHeader: false,
  // Next 16.4+ otherwise writes an AGENTS.md into the repo on every `next dev`.
  agentRules: false,
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "akhilvanga.com" }],
        destination: "https://www.akhilvanga.com/:path*",
        permanent: true,
      },
      { source: "/pip", destination: "/drift", permanent: true },
      { source: "/drift/coast", destination: "/drift", permanent: true },
      { source: "/drift/arrival", destination: "/drift", permanent: true },
      { source: "/ux-architect", destination: "/planner", permanent: true },
      { source: "/ai-lab", destination: "/planner", permanent: true },
      { source: "/ai-lab/ai-ux-research-to-prd", destination: "/planner", permanent: true },
      { source: "/ai-lab/figma-mcp-claude-design-system", destination: "/design-system", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
