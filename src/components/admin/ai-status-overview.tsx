'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button, Pill, useTranslation } from '@payloadcms/ui'
import { createTRPCClient, httpBatchLink } from '@trpc/client'
import type { AiOverview } from '@/server/ai'
import type { AdminTranslationKeys, AdminTranslations } from '@/i18n/admin-translations'
import type { AppRouter } from '@/server/trpc/router'

/**
 * AI overview on the default Payload admin dashboard.
 *
 * Shows overall availability, every provider/model candidate with its health,
 * and simple controls to recheck, enable/disable and reorder candidates.
 * Preferences persist to the `ai-routing` global and take effect immediately.
 *
 * Uses a small standalone tRPC client: the admin is not wrapped in the
 * learner app providers, but same-origin requests carry the admin session.
 */

const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: '/api/trpc' })],
})

/** Tailwind is not loaded inside the admin bundle, so layout uses inline styles. */
const styles = {
  wrap: {
    marginBottom: '1rem',
    padding: '1rem 1.25rem',
    border: '1px solid var(--theme-elevation-150)',
    borderRadius: '8px',
    background: 'var(--theme-elevation-50)',
  } as React.CSSProperties,
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    flexWrap: 'wrap' as const,
    marginBottom: '0.75rem',
  } as React.CSSProperties,
  title: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
  } as React.CSSProperties,
  muted: { color: 'var(--theme-elevation-500)', fontSize: '0.8rem' } as React.CSSProperties,
  row: { display: 'flex', flexDirection: 'column', gap: '0.4rem' } as React.CSSProperties,
  card: {
    padding: '0.6rem 0.75rem',
    border: '1px solid var(--theme-elevation-150)',
    borderRadius: '6px',
    background: 'var(--theme-elevation-0)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  } as React.CSSProperties,
  line: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    flexWrap: 'wrap' as const,
  } as React.CSSProperties,
  name: { fontWeight: 600, fontSize: '0.9rem' } as React.CSSProperties,
  detail: { fontSize: '0.8rem', color: 'var(--theme-elevation-500)' } as React.CSSProperties,
  failure: { fontSize: '0.78rem', color: 'var(--theme-error-500)' } as React.CSSProperties,
  actions: { display: 'flex', gap: '0.35rem', flexWrap: 'wrap' as const },
}

const healthPillStyle: Record<string, 'success' | 'error' | 'warning' | 'light-gray'> = {
  operational: 'success',
  'rate-limited': 'warning',
  unavailable: 'error',
  checking: 'light-gray',
  unchecked: 'light-gray',
  unconfigured: 'light-gray',
  disabled: 'light-gray',
}

export function AiStatusOverview() {
  const { t } = useTranslation<AdminTranslations, AdminTranslationKeys>()
  const [overview, setOverview] = useState<AiOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    const initial = async () => {
      try {
        const result = await trpc.aiAdmin.overview.query()
        if (!cancelled) {
          setOverview(result)
          setError(null)
        }
      } catch {
        if (!cancelled) setError(t('custom:ai:failed'))
      }
    }
    void initial()
    return () => {
      cancelled = true
    }
  }, [t])

  const run = useCallback(
    async (action: () => Promise<AiOverview>) => {
      setBusy(true)
      try {
        setOverview(await action())
        setError(null)
      } catch {
        setError(t('custom:ai:failed'))
      } finally {
        setBusy(false)
      }
    },
    [t],
  )

  return (
    <div style={styles.wrap}>
      <div style={styles.header}>
        <h2 style={styles.title}>{t('custom:ai:title')}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {overview ? (
            <Pill
              pillStyle={
                overview.hasOperational ? 'success' : overview.available ? 'warning' : 'error'
              }
            >
              {overview.available
                ? overview.hasOperational
                  ? t('custom:ai:available')
                  : t('custom:ai:noOperational')
                : t('custom:ai:disabled')}
            </Pill>
          ) : null}
          <Button
            size="small"
            buttonStyle="secondary"
            disabled={busy}
            onClick={() => void run(() => trpc.aiAdmin.recheckAll.mutate())}
          >
            {busy ? t('custom:ai:saving') : t('custom:ai:recheckAll')}
          </Button>
        </div>
      </div>

      {error ? <p style={styles.failure}>{error}</p> : null}

      {!overview ? null : overview.candidates.length === 0 ? (
        <p style={styles.muted}>{t('custom:ai:noCandidates')}</p>
      ) : (
        <div style={styles.row}>
          {overview.candidates.map((candidate) => (
            <div key={candidate.id} style={styles.card}>
              <div style={styles.line}>
                <span>
                  <span style={styles.muted}>{candidate.attemptOrder}. </span>
                  <span style={styles.name}>{candidate.displayName}</span>{' '}
                  <span style={styles.muted}>
                    {candidate.provider} · {candidate.modelId}
                  </span>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Pill pillStyle={healthPillStyle[candidate.health] ?? 'light-gray'}>
                    {candidate.health}
                  </Pill>
                  <Pill pillStyle={candidate.credentialsConfigured ? 'success' : 'light-gray'}>
                    {candidate.credentialsConfigured
                      ? t('custom:ai:configured')
                      : t('custom:ai:notConfigured')}
                  </Pill>
                </span>
              </div>
              <div style={styles.detail}>
                {t('custom:ai:latency')}:{' '}
                {candidate.latencyMs !== null ? `${candidate.latencyMs} ms` : '–'}
                {' · '}
                {t('custom:ai:lastChecked')}:{' '}
                {candidate.lastCheckedAt
                  ? new Date(candidate.lastCheckedAt).toLocaleTimeString()
                  : t('custom:ai:never')}
                {!candidate.eligible && candidate.credentialsConfigured && candidate.enabled
                  ? ' · cooling down'
                  : ''}
              </div>
              {candidate.failureReason ? (
                <div style={styles.failure}>{candidate.failureReason}</div>
              ) : null}
              <div style={styles.actions}>
                <Button
                  size="small"
                  buttonStyle="secondary"
                  disabled={busy || !candidate.credentialsConfigured}
                  onClick={() => void run(() => trpc.aiAdmin.recheck.mutate({ id: candidate.id }))}
                >
                  {t('custom:ai:recheck')}
                </Button>
                <Button
                  size="small"
                  buttonStyle="secondary"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      trpc.aiAdmin.setEnabled.mutate({
                        id: candidate.id,
                        enabled: !candidate.enabled,
                      }),
                    )
                  }
                >
                  {candidate.enabled ? t('custom:ai:disable') : t('custom:ai:enable')}
                </Button>
                <Button
                  size="small"
                  buttonStyle="secondary"
                  disabled={busy || candidate.attemptOrder <= 1}
                  onClick={() =>
                    void run(() => trpc.aiAdmin.move.mutate({ id: candidate.id, direction: 'up' }))
                  }
                >
                  {t('custom:ai:moveUp')}
                </Button>
                <Button
                  size="small"
                  buttonStyle="secondary"
                  disabled={busy || candidate.attemptOrder >= overview.candidates.length}
                  onClick={() =>
                    void run(() =>
                      trpc.aiAdmin.move.mutate({ id: candidate.id, direction: 'down' }),
                    )
                  }
                >
                  {t('custom:ai:moveDown')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
