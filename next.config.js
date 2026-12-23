/** @type {import('next').NextConfig} */
const nextConfig = {
  swcMinify: true,
  compress: true,
  modularizeImports: {
    'framer-motion': {
      transform: 'framer-motion/dist/{{member}}',
    },
    'recharts': {
      transform: 'recharts/es6/{{member}}',
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'ALLOWALL' }
        ]
      }
    ]
  },
  staticPageGenerationTimeout: 120,
  experimental: {
    optimizePackageImports: ['framer-motion', 'recharts'],
  },
}
module.exports = nextConfig
