'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { Sparkles } from 'lucide-react'

import { useTRPC } from '@/providers/trpc-provider'
import { StatusCard, CardSkeleton, CardError } from '@/components/home/status-card'
import { Button } from '@/components/ui/button'

/** Reports whether the AI subsystem is configured (no secrets exposed). */
export function AiStatusCard() {
  const t = useTranslations('home.ai')
  const trpc = useTRPC()
  const { data, isPending, isError, refetch } = useQuery(trpc.ai.status.queryOptions())

  return (
    <StatusCard title={t('title')} description={t('description')} icon={<Sparkles aria-hidden />}>
      {isPending ? (
        <CardSkeleton />
      ) : isError ? (
        <CardError onRetry={() => void refetch()} />
      ) : data?.enabled ? (
        <div className="flex flex-col items-start gap-2">
          <span className="font-medium">{t('enabled', { model: data.model ?? '' })}</span>
          <Button asChild size="sm" variant="secondary">
            <Link href="/chat">{t('tryIt')}</Link>
          </Button>
        </div>
      ) : (
        <span className="text-muted-foreground">{t('disabled')}</span>
      )}
    </StatusCard>
  )
}
