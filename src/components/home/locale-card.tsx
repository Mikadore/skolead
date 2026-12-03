'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { Languages } from 'lucide-react'

import { useTRPC } from '@/providers/trpc-provider'
import { StatusCard, CardSkeleton, CardError } from '@/components/home/status-card'

/** Locale input is validated with the shared locale schema. */
export function LocaleCard() {
  const t = useTranslations('home.locale')
  const locale = useLocale()
  const trpc = useTRPC()
  const { data, isPending, isError, refetch } = useQuery(trpc.demo.locale.queryOptions({ locale }))

  return (
    <StatusCard title={t('title')} description={t('description')} icon={<Languages aria-hidden />}>
      {isPending ? (
        <CardSkeleton />
      ) : isError ? (
        <CardError onRetry={() => void refetch()} />
      ) : (
        <div className="flex flex-col gap-1">
          <span className="font-medium">{t('date', { date: data?.formattedDate ?? '' })}</span>
        </div>
      )}
    </StatusCard>
  )
}
