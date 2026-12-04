import { withPayload } from '@payloadcms/next/withPayload'
import createNextIntlPlugin from 'next-intl/plugin'
import type { NextConfig } from 'next'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const nextConfig: NextConfig = {
  // Required for the standalone runner stage of the Dockerfile.
  output: 'standalone',
  // Extra hosts that may load `next dev` resources; ignored in production.
  allowedDevOrigins: ['skolead.rudd-alkaid.ts.net', 'skolead.mikadore.dev'],
  async rewrites() {
    return [{ source: '/content/:filename', destination: '/api/media/file/:filename' }]
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
}

export default withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })
