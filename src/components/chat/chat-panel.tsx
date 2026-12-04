'use client'

import { useMemo } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useLocale, useTranslations } from 'next-intl'

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation'
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message'
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from '@/components/ai-elements/prompt-input'
import { MessageSquare } from 'lucide-react'
import { toChatRequestMessages } from '@/schemas/chat'

/**
 * Minimal authenticated streaming chat view using useChat and AI Elements.
 * Conversations are not persisted; this is an integration test surface.
 */
export function ChatPanel() {
  const t = useTranslations('chat')
  const locale = useLocale()

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        // Locale travels with each request; the server validates it.
        prepareSendMessagesRequest: ({ messages }) => ({
          body: { messages: toChatRequestMessages(messages), locale },
        }),
      }),
    [locale],
  )

  const { messages, sendMessage, status, error, stop } = useChat({ transport })

  function handleSubmit(message: PromptInputMessage) {
    const text = message.text?.trim()
    if (!text) return
    void sendMessage({ text })
  }

  const isStreaming = status === 'submitted' || status === 'streaming'

  return (
    <div className="flex h-[65dvh] flex-col overflow-hidden rounded-lg border bg-card">
      <Conversation className="flex-1">
        <ConversationContent className="px-4 py-4">
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<MessageSquare className="size-10 text-muted-foreground" />}
              title={t('title')}
              description={t('subtitle')}
            />
          ) : (
            messages.map((message) => (
              <Message from={message.role} key={message.id}>
                <MessageContent>
                  {message.parts.map((part, index) =>
                    part.type === 'text' && part.text.length > 0 ? (
                      <MessageResponse key={`${message.id}-${index}`}>{part.text}</MessageResponse>
                    ) : null,
                  )}
                </MessageContent>
              </Message>
            ))
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {error ? <p className="px-4 pb-2 text-sm text-destructive">{t('error')}</p> : null}

      <PromptInput onSubmit={handleSubmit} className="m-3 mt-auto rounded-md">
        <PromptInputTextarea placeholder={t('placeholder')} />
        <PromptInputSubmit
          className="absolute right-1 bottom-1"
          status={isStreaming ? 'streaming' : 'ready'}
          onClick={isStreaming ? () => stop() : undefined}
        />
      </PromptInput>
    </div>
  )
}
