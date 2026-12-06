import type { NextConfig } from 'next';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// This project lives inside the backend repo but is its own project; without an explicit
// root Next picks up the parent repo's lockfile.
const root = dirname(fileURLToPath(import.meta.url));

// The Content-Security-Policy is set per request in src/proxy.ts (it needs a nonce).
// Everything that does not vary per request is set here.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // A self-contained server build for containers (see Dockerfile).
  output: 'standalone',
  outputFileTracingRoot: root,
  turbopack: { root },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
