import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Info } from 'lucide-react'

import { PlaceholderBadge } from '@/components/placeholder-badge'
import { requirePageUser } from '@/server/auth/page'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('appHome')
  return { title: t('title') }
}

/** Temporary: enough sample content to try scrolling until real content exists. */
const SAMPLE_SECTIONS = 15

/**
 * Signed-in home page. Everything here is a placeholder until the real
 * dashboard exists, and is labelled as such on the page.
 */
export default async function AppHomePage() {
  await requirePageUser()

  const [t, tPlaceholder] = await Promise.all([
    getTranslations('appHome'),
    getTranslations('placeholder'),
  ])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p
        role="note"
        className="mb-8 flex items-start gap-3 rounded-xl border border-dashed border-muted-foreground/50 bg-muted px-4 py-3 text-sm text-muted-foreground"
      >
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        {tPlaceholder('notice')}
      </p>

      <h1 className="flex flex-wrap items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        {t('title')}
        <PlaceholderBadge className="text-muted-foreground" />
      </h1>

      <div className="mt-8 flex flex-col gap-8">
        {Array.from({ length: SAMPLE_SECTIONS }, (_, index) => (
          <section key={index} className="flex flex-col gap-2">
            <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight">
              {t('sampleHeading', { number: index + 1 })}
              <PlaceholderBadge className="text-muted-foreground" />
            </h2>
            <p className="leading-relaxed text-muted-foreground">{t('sampleText')}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
