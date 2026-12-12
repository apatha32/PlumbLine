import path from 'node:path'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The repo root, so the app can import the shared design tokens (../design) and milestone status (../docs).
  turbopack: {
    root: path.join(__dirname, '..'),
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  poweredByHeader: false,
}

export default nextConfig
