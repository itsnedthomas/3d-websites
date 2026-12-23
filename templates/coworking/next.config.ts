import type { NextConfig } from 'next';
const config: NextConfig = {
  reactStrictMode: false,
  devIndicators: false,
  headers: async () => [{ source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] }],
};
export default config;
