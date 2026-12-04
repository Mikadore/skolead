import type { Metadata, Viewport } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { Toaster } from 'sonner'

import { ServiceWorkerRegistrar } from '@/components/pwa/service-worker-registrar'
import { AppProviders } from '@/providers/trpc-provider'
import { APP_NAME } from '@/lib/site'
import { loadConfig } from '@/server/config'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const [t, config] = await Promise.all([getTranslations('app'), loadConfig()])
  return {
    metadataBase: new URL(config.app.baseUrl),
    title: {
      default: APP_NAME,
      template: `%s · ${APP_NAME}`,
    },
    description: t('tagline'),
    applicationName: APP_NAME,
    manifest: '/manifest.webmanifest',
    icons: {
      icon: [{ url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' }],
      apple: '/icons/icon-192.png',
    },
    appleWebApp: {
      capable: true,
      title: APP_NAME,
      statusBarStyle: 'black-translucent',
    },
    formatDetection: { telephone: false },
  }
}

export const viewport: Viewport = {
  themeColor: '#0e3a2f',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default async function LearnerLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <NextIntlClientProvider>
          <AppProviders>
            <ServiceWorkerRegistrar />
            {/* Page chrome lives in the route group layouts: (site) has the
                header and footer, (app) has the sidebar. */}
            {children}
          </AppProviders>
        </NextIntlClientProvider>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  )
}
