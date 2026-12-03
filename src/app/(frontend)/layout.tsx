import type { Metadata, Viewport } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { Toaster } from 'sonner'

import { AppHeader } from '@/components/layout/app-header'
import { AppFooter } from '@/components/layout/app-footer'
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
            <AppHeader />
            <main className="flex-1">{children}</main>
            <AppFooter />
          </AppProviders>
        </NextIntlClientProvider>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  )
}
