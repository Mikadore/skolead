import type { ContextDocument } from '@/schemas/ai-context'

/**
 * Pure, replaceable lexical ranking behind the knowledge base context source
 * and the browser search. No database access: callers pass snapshots in.
 *
 * Ranking weights: title, keywords and questions outweigh topic and summary,
 * which outweigh the body. Text is matched without diacritics, common words
 * are ignored and terms match by prefix so Czech inflections ("nástroje")
 * still find "nástroj". Results carry a passage around the best body match,
 * not the whole body.
 */

/** Lowercase without diacritics, so "prescas" finds "přesčas". */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Normalized text plus, per normalized character, its original index. */
export function normalizeWithMap(value: string): { text: string; map: number[] } {
  let text = ''
  const map: number[] = []
  let rawIndex = 0
  for (const char of value) {
    for (const normalizedChar of normalize(char)) {
      text += normalizedChar
      map.push(rawIndex)
    }
    rawIndex += char.length
  }
  return { text, map }
}

/** Words that never make a document relevant on their own. */
const STOP_WORDS = new Set([
  // English
  'the',
  'and',
  'for',
  'you',
  'your',
  'with',
  'that',
  'this',
  'what',
  'how',
  'when',
  'where',
  'who',
  'why',
  'are',
  'can',
  'does',
  'did',
  'from',
  'have',
  'has',
  'was',
  'were',
  'will',
  'would',
  'should',
  'could',
  'into',
  'about',
  'after',
  'before',
  'their',
  'them',
  'they',
  'there',
  'than',
  'then',
  'some',
  'any',
  'all',
  'not',
  'but',
  'get',
  'its',
  'his',
  'her',
  'she',
  'him',
  'per',
  'via',
  // Czech
  'jako',
  'pro',
  'přes',
  'který',
  'které',
  'kteří',
  'jak',
  'proč',
  'kde',
  'kdy',
  'kdo',
  'jeho',
  'její',
  'jejich',
  'tato',
  'tento',
  'tyto',
  'jsou',
  'být',
  'byl',
  'byla',
  'bylo',
  'mohu',
  'můžu',
  'můžeme',
  'potřebuji',
  'chci',
  'mám',
  'máme',
  'nás',
  'nám',
  'vás',
  'vám',
  'tady',
  'také',
  'tak',
  'velmi',
  'více',
  'méně',
])

/** Field weights: who the match is found matters more than where. */
const WEIGHTS = {
  title: 8,
  keywords: 6,
  questions: 6,
  topic: 3,
  summary: 3,
  body: 2,
} as const

/** Matches are found by prefix so Czech inflections count too. */
const PREFIX_BONUS = 0.5

/** Longest word continuation still treated as an inflection of the term. */
const MAX_INFLECTION_LENGTH = 2

/** Passage size returned for one search hit. */
export const PASSAGE_CHARS = 1_200
/** Short teaser for lists and UI metadata. */
export const EXCERPT_CHARS = 280

/**
 * Score below which an article counts as not relevant. With IDF weighting,
 * matches on words that appear across the whole corpus contribute almost
 * nothing, so this cutoff keeps only articles with at least one distinctive
 * match. Off-topic queries therefore retrieve nothing, and answers can
 * honestly say they are general knowledge.
 */
const MIN_SCORE = 2

/** One article snapshot handed to the ranker. */
export interface SearchableArticle {
  id: number
  href: string
  title: string
  summary: string | null
  body: string
  topicTitle: string | null
  keywords: string[]
  questions: string[]
  contentType: string
  source: string | null
}

export interface ArticleSearchResult {
  article: SearchableArticle
  score: number
}

/** Terms with their compiled matchers. */
interface QueryTerm {
  term: string
  regex: RegExp
}

/** Query terms worth matching: significant words, without stopwords. */
export function queryTerms(query: string): string[] {
  return normalize(query)
    .split(/[^a-z0-9+#.]+/)
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term))
    .slice(0, 12)
}

/** Word-start regex for one term (Czech folds to plain ASCII letters). */
function termRegex(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^a-z0-9])${escaped}`, 'd')
}

/** Index of the term itself inside a word-start regex match. */
function termStart(match: RegExpExecArray): number {
  const indices = match.indices?.[1]
  // The capturing group is the one-character boundary (empty for ^).
  return indices ? (indices[1] ?? match.index) : match.index
}

/**
 * 1 for a word match, 0.5 for a prefix-only match, 0 when absent.
 *
 * A prefix match only counts when the matched word continues the term by at
 * most two characters — a Czech inflection ("-a", "-em", "-ech"). Longer
 * continuations ("multi" inside "multiple") are different words, not
 * inflections, and would let short query words match unrelated text.
 */
function fieldScore(haystack: string, regex: RegExp, term: string): number {
  const match = regex.exec(haystack)
  if (!match) return 0
  const start = termStart(match)
  let end = start + term.length
  while (end < haystack.length && /[a-z0-9]/.test(haystack[end] ?? '')) end++
  const continuation = end - start - term.length
  if (continuation > MAX_INFLECTION_LENGTH) return 0
  return continuation === 0 ? 1 : PREFIX_BONUS
}

/** One article's searchable fields, normalized once per ranking run. */
interface NormalizedArticle {
  article: SearchableArticle
  title: string
  keywords: string
  questions: string
  topic: string
  summary: string
  body: string
}

/**
 * Scores one article against the terms; 0 means "not relevant". Each term's
 * contribution is scaled by its IDF weight, so words that appear in most
 * articles ("way", "team") cannot dominate a query.
 */
function scoreArticle(
  entry: NormalizedArticle,
  terms: QueryTerm[],
  idf: (term: string) => number,
): number {
  let score = 0
  for (const { regex, term } of terms) {
    const weight = idf(term)
    score += fieldScore(entry.title, regex, term) * WEIGHTS.title * weight
    score += fieldScore(entry.keywords, regex, term) * WEIGHTS.keywords * weight
    score += fieldScore(entry.questions, regex, term) * WEIGHTS.questions * weight
    if (entry.topic) score += fieldScore(entry.topic, regex, term) * WEIGHTS.topic * weight
    if (entry.summary) score += fieldScore(entry.summary, regex, term) * WEIGHTS.summary * weight
    score += fieldScore(entry.body, regex, term) * WEIGHTS.body * weight
  }
  return score
}

/** Ranks the articles and returns the hits, best first. */
export function rankArticles(articles: SearchableArticle[], query: string): ArticleSearchResult[] {
  const terms: QueryTerm[] = queryTerms(query).map((term) => ({ term, regex: termRegex(term) }))
  if (terms.length === 0 || articles.length === 0) return []

  const entries: NormalizedArticle[] = articles.map((article) => ({
    article,
    title: normalize(article.title),
    keywords: normalize(article.keywords.join(' ')),
    questions: normalize(article.questions.join(' ')),
    topic: article.topicTitle ? normalize(article.topicTitle) : '',
    summary: article.summary ? normalize(article.summary) : '',
    body: normalize(article.body),
  }))

  // Document frequency per term across the snapshot, then a smooth IDF:
  // a term found in every article carries no information (weight ~0), a
  // term unique to one article carries the most.
  const documentFrequency = new Map<string, number>()
  for (const entry of entries) {
    const haystack = `${entry.title} ${entry.keywords} ${entry.questions} ${entry.topic} ${entry.summary} ${entry.body}`
    for (const { term } of terms) {
      if (termRegex(term).test(haystack)) {
        documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1)
      }
    }
  }
  const idf = (term: string): number => {
    const frequency = documentFrequency.get(term) ?? 0
    return frequency === 0 ? Math.log(entries.length) : Math.log(entries.length / frequency)
  }

  return entries
    .map((entry) => ({ article: entry.article, score: scoreArticle(entry, terms, idf) }))
    .filter((result) => result.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
}

/**
 * Passage around the best body match (or the start of the body when the
 * match was only in metadata such as the title).
 */
export function bodyPassage(body: string, query: string, maxChars: number): string {
  const terms = queryTerms(query)
  const { text, map } = normalizeWithMap(body)
  let best = -1
  for (const term of terms) {
    const match = termRegex(term).exec(text)
    if (match) {
      const start = termStart(match)
      if (best === -1 || start < best) best = start
    }
  }

  if (best === -1) return clip(body, 0, maxChars)
  const originalStart = map[Math.min(best, map.length - 1)] ?? 0
  const from = Math.max(0, originalStart - 120)
  return clip(body, from, maxChars)
}

/** Clips a passage at word boundaries with ellipsis markers. */
function clip(value: string, from: number, maxChars: number): string {
  const start = from <= 0 ? 0 : nextBoundary(value, from)
  const end = Math.min(value.length, start + maxChars)
  const clipped = value.slice(start, nextBoundary(value, end, false))
  const prefix = start > 0 ? '…' : ''
  const suffix = start + clipped.length < value.length ? '…' : ''
  return `${prefix}${clipped.trim()}${suffix}`
}

/** Moves to the previous (or next) whitespace boundary. */
function nextBoundary(value: string, index: number, back = true): number {
  const step = back ? -1 : 1
  let position = index
  while (position > 0 && position < value.length && !/\s/.test(value[position] ?? '')) {
    position += step
  }
  if (back) return position <= 0 ? 0 : Math.min(position + 1, index)
  return position
}

/** Builds one context document from a scored article and its passage. */
export function toContextDocument(
  article: SearchableArticle,
  query: string,
  options: { sourceId: string; maxChars: number },
): ContextDocument {
  const content = bodyPassage(article.body, query, options.maxChars)
  const excerpt = clip(article.body, 0, EXCERPT_CHARS)
  return {
    sourceId: options.sourceId,
    id: article.href.split('/').pop() ?? String(article.id),
    title: article.title,
    url: article.href,
    excerpt,
    content,
    metadata: {
      contentType: article.contentType,
      ...(article.topicTitle ? { topic: article.topicTitle } : {}),
      ...(article.source ? { source: article.source } : {}),
    },
    truncated: article.body.length > content.length,
  }
}
