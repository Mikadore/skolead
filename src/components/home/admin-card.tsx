'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { ShieldCheck } from 'lucide-react'

import { useTRPC } from '@/providers/trpc-provider'
import { StatusCard, CardSkeleton, CardError } from '@/components/home/status-card'

/**
 * Calls an adminProcedure. When signed in without the admin role the server
 * answers 403; the card renders a friendly, localized hint.
 */
export function AdminCard() {
  const t = useTranslations('home.admin')
  const trpc = useTRPC()
  const { data, isPending, isError, error, refetch } = useQuery(trpc.admin.stats.queryOptions())

  const forbidden = isError && error?.data?.code === 'FORBIDDEN'
  const unauthorized = isError && error?.data?.code === 'UNAUTHORIZED'

  return (
    <StatusCard
      title={t('title')}
      description={t('description')}
      icon={<ShieldCheck aria-hidden />}
    >
      {isPending ? (
        <CardSkeleton />
      ) : forbidden || unauthorized ? (
        <span className="text-muted-foreground">{t('requiresAdmin')}</span>
      ) : isError ? (
        <CardError onRetry={() => void refetch()} />
      ) : (
        <span className="font-medium">{t('users', { count: data?.users ?? 0 })}</span>
      )}
    </StatusCard>
  )
}
