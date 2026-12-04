'use client'

import { useMemo } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, getToolName, type ToolUIPart } from 'ai'
import { useLocale, useTranslations } from 'next-intl'
import { LoaderCircle, MessageSquare } from 'lucide-react'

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
import { Source, Sources, SourcesContent, SourcesTrigger } from '@/components/ai-elements/sources'
import {
  readDocumentOutputSchema,
  searchKnowledgeOutputSchema,
  type ContextDocumentRef,
} from '@/schemas/ai-context'
import { toChatRequestMessages, type ChatUIMessage } from '@/schemas/chat'

/**
 * Knowledge-aware streaming chat view using useChat and AI Elements.
 * Conversations are not persisted. Tool parts drive "searching/reading"
 * indicators while a reply streams; finished answers list the sources they
 * could consult and the model that produced them.
 */

/** An article link shown under an answer. */
interface ChatSourceLink {
  url: string
  title: string
}

/** Static tool part (the server never emits dynamic tool parts). */
function isStaticToolPart(part: ChatUIMessage['parts'][number]): part is ToolUIPart {
  return part.type.startsWith('tool-')
}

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

  const { messages, sendMessage, status, error, stop } = useChat<ChatUIMessage>({ transport })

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
            messages.map((message, messageIndex) =>
              message.role === 'assistant' ? (
                <AssistantMessage
                  key={message.id}
                  message={message}
                  inFlight={isStreaming && messageIndex === messages.length - 1}
                />
              ) : (
                <Message from={message.role} key={message.id}>
                  <MessageContent>
                    {message.parts.map((part, index) =>
                      part.type === 'text' && part.text.length > 0 ? (
                        <MessageResponse key={`${message.id}-${index}`}>
                          {part.text}
                        </MessageResponse>
                      ) : null,
                    )}
                  </MessageContent>
                </Message>
              ),
            )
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

function AssistantMessage({ message, inFlight }: { message: ChatUIMessage; inFlight: boolean }) {
  return (
    <Message from={message.role}>
      <MessageContent>
        {message.parts.map((part, index) => {
          if (part.type === 'text' && part.text.length > 0) {
            return <MessageResponse key={`${message.id}-${index}`}>{part.text}</MessageResponse>
          }
          if (isStaticToolPart(part)) {
            return <ToolIndicator key={part.toolCallId} part={part} inFlight={inFlight} />
          }
          return null
        })}
      </MessageContent>
      {!inFlight ? <MessageFootnote message={message} /> : null}
    </Message>
  )
}

/** In-flight status line for one tool part. */
function ToolIndicator({ part, inFlight }: { part: ToolUIPart; inFlight: boolean }) {
  const t = useTranslations('chat')
  if (!inFlight) return null

  if (getToolName(part) === 'searchKnowledge') {
    return part.state === 'output-available' ? null : <Pending label={t('searchingKnowledge')} />
  }
  if (getToolName(part) === 'readDocument') {
    if (part.state === 'output-available') {
      const parsed = readDocumentOutputSchema.safeParse(part.output)
      const title = parsed.success && 'document' in parsed.data ? parsed.data.document.title : null
      return <Pending label={title ? t('readingDocumentTitle', { title }) : t('readingDocument')} />
    }
    return <Pending label={t('readingDocument')} />
  }
  return null
}

function Pending({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
      {label}
    </p>
  )
}

/**
 * Footnote under a finished answer: consulted sources, the general-knowledge
 * label when nothing was retrieved, and the model(s) that produced it
 * (repeated when routing switched models between steps).
 */
function MessageFootnote({ message }: { message: ChatUIMessage }) {
  const t = useTranslations('chat')
  const sourceLinks = collectSourceLinks(message)
  const models = message.metadata?.models ?? []

  return (
    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
      {sourceLinks.length > 0 ? (
        <Sources count={sourceLinks.length}>
          <SourcesTrigger>
            <span className="font-medium">{t('sourcesConsulted')}</span>
          </SourcesTrigger>
          <SourcesContent>
            {sourceLinks.map((source) => (
              <Source key={source.url} href={source.url}>
                {source.title}
              </Source>
            ))}
          </SourcesContent>
        </Sources>
      ) : (
        <p className="italic">{t('generalKnowledge')}</p>
      )}
      {models.length > 0 ? (
        <p>
          {t('modelLabel')}:{' '}
          {models.map((model) => `${model.provider} · ${model.modelId}`).join(', ')}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Sources an answer could consult: automatically retrieved ones from the
 * message metadata plus documents returned by its tools. The label only
 * claims consultation, not that every source was used in the answer.
 */
function collectSourceLinks(message: ChatUIMessage): ChatSourceLink[] {
  const links = new Map<string, string>()
  for (const ref of message.metadata?.sources ?? []) {
    if (ref.url) links.set(ref.url, ref.title)
  }
  for (const part of message.parts) {
    if (!isStaticToolPart(part) || part.state !== 'output-available') continue
    const search = searchKnowledgeOutputSchema.safeParse(part.output)
    if (search.success && 'results' in search.data) {
      for (const result of search.data.results) {
        if (hasUrl(result)) links.set(result.url, result.title)
      }
      continue
    }
    const read = readDocumentOutputSchema.safeParse(part.output)
    if (read.success && 'document' in read.data && read.data.document.url) {
      links.set(read.data.document.url, read.data.document.title)
    }
  }
  return [...links].map(([url, title]) => ({ url, title }))
}

/** Narrows a search result to one with a usable link. */
function hasUrl(value: ContextDocumentRef): value is ContextDocumentRef & { url: string } {
  return typeof value.url === 'string' && value.url.length > 0
}
