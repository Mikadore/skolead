import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import { AdminCard } from '@/components/home/admin-card'
import { AiStatusCard } from '@/components/home/ai-status-card'
import { IdentityCard } from '@/components/home/identity-card'
import { LocaleCard } from '@/components/home/locale-card'
import { PublicPingCard } from '@/components/home/status-card'
import { ProtectedCard } from '@/components/home/protected-card'
import { Reveal } from '@/components/motion/reveal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

/**
 * Integration smoke test for the learner interface: localization,
 * authentication, tRPC procedure kinds, loading/error states and styling.
 * Intentionally minimal - replace it with the real product home.
 */
export default async function HomePage() {
  const t = await getTranslations('home')

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <Reveal className="mb-10 flex flex-col gap-4">
        <Badge variant="secondary" className="w-fit">
          {t('ai.title')} · tRPC · Payload · next-intl
        </Badge>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {t('title')}
        </h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">{t('subtitle')}</p>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/admin">
            {t('adminPanel')}
            <ArrowUpRight aria-hidden />
          </Link>
        </Button>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Reveal delay={0.05}>
          <PublicPingCard />
        </Reveal>
        <Reveal delay={0.1}>
          <IdentityCard />
        </Reveal>
        <Reveal delay={0.15}>
          <ProtectedCard />
        </Reveal>
        <Reveal delay={0.2}>
          <AdminCard />
        </Reveal>
        <Reveal delay={0.25}>
          <LocaleCard />
        </Reveal>
        <Reveal delay={0.3}>
          <AiStatusCard />
        </Reveal>
      </div>
    </div>
  )
}
