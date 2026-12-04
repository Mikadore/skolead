import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Sparkles } from 'lucide-react'

import { ChatPanel } from '@/components/chat/chat-panel'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { isAiConfigured } from '@/server/config'
import { requirePageUser } from '@/server/auth/page'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('chat')
  return { title: t('title') }
}

/**
 * Protected AI integration test view. Requires a session; shows a friendly
 * notice when the AI subsystem is not configured instead of failing.
 */
export default async function ChatPage() {
  await requirePageUser()

  const t = await getTranslations('chat')
  const aiConfigured = isAiConfigured()

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center gap-2">
        <Sparkles className="size-5 text-primary" aria-hidden />
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
      </div>

      {aiConfigured ? (
        <ChatPanel />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
            <CardDescription>{t('disabled')}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{t('subtitle')}</CardContent>
        </Card>
      )}
    </div>
  )
}
