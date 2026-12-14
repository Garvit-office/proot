import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  // Monorepo: trace files from the repo root and compile the shared workspace package (needed on Vercel).
  outputFileTracingRoot: path.join(__dirname, '../..'),
  transpilePackages: ['@proot/shared'],
  env: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api',
    NEXT_PUBLIC_WEBUSER_URL: process.env.NEXT_PUBLIC_WEBUSER_URL ?? 'http://localhost:3000',
  },
};

export default nextConfig;
