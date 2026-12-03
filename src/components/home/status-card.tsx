'use client'

import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'

import { useTRPC } from '@/providers/trpc-provider'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Shared smoke-test card: loading skeleton, error state with retry, and
 * content slot. Demonstrates TanStack Query integration.
 */
export function StatusCard({
  title,
  description,
  icon,
  children,
  className,
}: {
  title: string
  description: string
  icon?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <Card className={cn('h-full', className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">{children}</CardContent>
    </Card>
  )
}

export function CardSkeleton() {
  return <Skeleton className="h-5 w-3/4" />
}

export function CardError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('common')
  return (
    <div className="flex items-center gap-2">
      <span className="text-destructive">{t('error')}</span>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {t('retry')}
      </Button>
    </div>
  )
}

/** Public procedure example. */
export function PublicPingCard() {
  const t = useTranslations('home.publicApi')
  const trpc = useTRPC()
  const { isPending, isError, refetch } = useQuery(trpc.health.ping.queryOptions())

  return (
    <StatusCard title={t('title')} description={t('description')} icon="🌐">
      {isPending ? (
        <CardSkeleton />
      ) : isError ? (
        <CardError onRetry={() => void refetch()} />
      ) : (
        <span className="inline-flex items-center gap-1.5 font-medium text-primary">
          <span className="size-2 rounded-full bg-primary" aria-hidden />
          {t('ok')}
        </span>
      )}
    </StatusCard>
  )
}
