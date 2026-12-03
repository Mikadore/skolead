'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { Lock } from 'lucide-react'

import { useTRPC } from '@/providers/trpc-provider'
import { StatusCard, CardSkeleton, CardError } from '@/components/home/status-card'

/**
 * Calls a protectedProcedure. When signed out the server answers 401; the
 * card renders a friendly, localized hint instead of an error.
 */
export function ProtectedCard() {
  const t = useTranslations('home.protected')
  const trpc = useTRPC()
  const { data, isPending, isError, error, refetch } = useQuery(trpc.demo.secured.queryOptions())

  const unauthorized = isError && error?.data?.code === 'UNAUTHORIZED'

  return (
    <StatusCard title={t('title')} description={t('description')} icon={<Lock aria-hidden />}>
      {isPending ? (
        <CardSkeleton />
      ) : unauthorized ? (
        <span className="text-muted-foreground">{t('requiresAuth')}</span>
      ) : isError ? (
        <CardError onRetry={() => void refetch()} />
      ) : (
        <span className="font-medium">{t('hello', { message: data?.message ?? '' })}</span>
      )}
    </StatusCard>
  )
}
