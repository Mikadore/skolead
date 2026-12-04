'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ArrowRight, Search } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { articleContentTypes, type ArticleContentType } from '@/schemas/knowledge-base'
import { cn } from '@/lib/utils'

import { ContentTypeIcon } from './components'
import type { KnowledgeListItem, KnowledgeTopicSummary } from './queries'

/** Lowercase without diacritics, so "prescas" finds "přesčas". */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export function KnowledgeBaseBrowser({
  topics,
  articles,
}: {
  topics: KnowledgeTopicSummary[]
  articles: KnowledgeListItem[]
}) {
  const t = useTranslations('knowledgeBase')
  const [query, setQuery] = useState('')
  const [type, setType] = useState<ArticleContentType | null>(null)
  const [topicId, setTopicId] = useState<number | null>(null)

  const topicTitles = useMemo(
    () => new Map(topics.map((topic) => [topic.id, topic.title])),
    [topics],
  )

  // Searchable text per article: full Markdown body and all search metadata.
  const haystacks = useMemo(
    () =>
      new Map(
        articles.map((article) => [
          article.id,
          normalize(
            [
              article.title,
              article.summary,
              article.searchText,
              article.source,
              topicTitles.get(article.topicId),
              ...article.keywords,
              ...article.questions,
            ]
              .filter(Boolean)
              .join(' '),
          ),
        ]),
      ),
    [articles, topicTitles],
  )

  const words = normalize(query).split(/\s+/).filter(Boolean)
  const matchesSearch = (article: KnowledgeListItem) =>
    words.every((word) => haystacks.get(article.id)?.includes(word))

  const searched = articles.filter(
    (article) => matchesSearch(article) && (topicId === null || article.topicId === topicId),
  )
  const results = searched.filter((article) => type === null || article.contentType === type)
  const typeCounts = articleContentTypes
    .map((value) => ({
      value,
      count: searched.filter((article) => article.contentType === value).length,
    }))
    .filter(({ value, count }) => count > 0 || value === type)
  const topicCount = (id: number) => articles.filter((article) => article.topicId === id).length
  const filtered = query !== '' || type !== null || topicId !== null

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <InputGroup className="h-14 rounded-full bg-card px-3 shadow-xs dark:bg-card">
          <InputGroupAddon>
            <Search aria-hidden className="size-5" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            className="text-base"
          />
        </InputGroup>

        <div role="group" aria-label={t('filterLabel')} className="flex flex-wrap gap-2">
          <FilterChip active={type === null} onClick={() => setType(null)}>
            {t('all')} <span className="tabular-nums">{searched.length}</span>
          </FilterChip>
          {typeCounts.map(({ value, count }) => (
            <FilterChip
              key={value}
              active={type === value}
              onClick={() => setType(type === value ? null : value)}
            >
              {t(`types.${value}`)} <span className="tabular-nums">{count}</span>
            </FilterChip>
          ))}
        </div>
      </div>

      <section aria-labelledby="kb-topics" className="flex flex-col gap-4">
        <h2 id="kb-topics" className="text-xl font-bold tracking-tight">
          {t('browseByTopic')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {topics.map((topic) => {
            const content = (
              <>
                <span className="font-semibold text-balance">{topic.title}</span>
                <span className="mt-auto flex items-center gap-1 pt-3 text-sm text-muted-foreground">
                  {t('items', { count: topicCount(topic.id) })}
                  {topic.href ? <ArrowRight aria-hidden className="size-3.5" /> : null}
                </span>
              </>
            )
            const cardClass =
              'flex min-h-28 flex-col rounded-2xl border border-transparent bg-card p-4 text-left shadow-xs transition hover:border-border hover:shadow-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'
            // The tools topic has its own overview page; other topics filter the list.
            return topic.href ? (
              <Link key={topic.id} href={topic.href} className={cardClass}>
                {content}
              </Link>
            ) : (
              <button
                key={topic.id}
                type="button"
                aria-pressed={topicId === topic.id}
                onClick={() => setTopicId(topicId === topic.id ? null : topic.id)}
                className={cn(
                  cardClass,
                  topicId === topic.id && 'border-primary ring-1 ring-primary',
                )}
              >
                {content}
              </button>
            )
          })}
        </div>
      </section>

      <section
        aria-labelledby="kb-results"
        aria-live="polite"
        className="rounded-2xl bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 border-b pb-3">
          <h2
            id="kb-results"
            className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase"
          >
            {t('results', { count: results.length })}
          </h2>
          {filtered ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('')
                setType(null)
                setTopicId(null)
              }}
            >
              {t('clearFilters')}
            </Button>
          ) : null}
        </div>
        {results.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">{t('noResults')}</p>
        ) : (
          <ul className="divide-y">
            {results.map((article) => (
              <li key={article.id}>
                <Link
                  href={article.href}
                  className="group -mx-2 flex items-center gap-4 rounded-xl px-2 py-3.5 transition-colors hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <ContentTypeIcon type={article.contentType} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold group-hover:underline group-hover:underline-offset-4">
                      {article.title}
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      {[topicTitles.get(article.topicId), article.source]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <Badge
                    variant="secondary"
                    className="hidden rounded-full px-2.5 font-semibold sm:inline-flex"
                  >
                    {t(`typeLabels.${article.contentType}`)}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant={active ? 'default' : 'outline'}
      aria-pressed={active}
      onClick={onClick}
      className={cn('h-9 rounded-full px-4 font-semibold', !active && 'bg-card dark:bg-card')}
    >
      {children}
    </Button>
  )
}
