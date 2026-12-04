import { BookOpen, FileText, Link2, Presentation, Wrench, type LucideIcon } from 'lucide-react'

import type { ArticleContentType } from '@/schemas/knowledge-base'
import { cn } from '@/lib/utils'

const typeIcons: Record<ArticleContentType, LucideIcon> = {
  lesson: BookOpen,
  document: FileText,
  presentation: Presentation,
  link: Link2,
  tool: Wrench,
}

export function ContentTypeIcon({
  type,
  className,
}: {
  type: ArticleContentType
  className?: string
}) {
  const Icon = typeIcons[type]
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground/80',
        className,
      )}
    >
      <Icon className="size-[1.1rem]" />
    </span>
  )
}

/** The dark green band at the top of knowledge base pages. */
export function KnowledgeHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: React.ReactNode
  title: string
  subtitle?: string | null
  children?: React.ReactNode
}) {
  return (
    <header className="bg-sidebar text-sidebar-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-9 sm:px-8 sm:pt-12 lg:px-12">
        {children}
        <p className="text-xs font-bold tracking-[0.12em] text-sidebar-primary uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-balance sm:text-5xl">{title}</h1>
        {subtitle ? (
          <p className="mt-3 max-w-2xl text-pretty text-sidebar-foreground/80">{subtitle}</p>
        ) : null}
      </div>
    </header>
  )
}
