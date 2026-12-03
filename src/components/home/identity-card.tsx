'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'

import { useTRPC } from '@/providers/trpc-provider'
import { StatusCard, CardSkeleton, CardError } from '@/components/home/status-card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

/** Shows the authenticated identity resolved through Payload. */
export function IdentityCard() {
  const t = useTranslations('home.identity')
  const trpc = useTRPC()
  const { data: user, isPending, isError, refetch } = useQuery(trpc.auth.me.queryOptions())

  return (
    <StatusCard title={t('title')} description={t('description')} icon="👤">
      {isPending ? (
        <CardSkeleton />
      ) : isError ? (
        <CardError onRetry={() => void refetch()} />
      ) : user ? (
        <div className="flex flex-col gap-1">
          <span className="font-medium">{t('signedInAs', { email: user.email })}</span>
          <Badge variant="secondary" className="w-fit">
            {t('role', { role: t(`roles.${user.role}`) })}
          </Badge>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-2">
          <span className="text-muted-foreground">{t('notSignedIn')}</span>
          <Button asChild size="sm">
            <Link href="/login">{t('goToLogin')}</Link>
          </Button>
        </div>
      )}
    </StatusCard>
  )
}
