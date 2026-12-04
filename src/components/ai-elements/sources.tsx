'use client'

import { ChevronDown, Paperclip } from 'lucide-react'
import { createContext, useContext, useState, type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/**
 * AI Elements "Sources": a collapsible list of documents an answer consulted.
 * The list is open by default; the trigger only reports the count, so the
 * label never claims every source was actually used in the answer.
 */

interface SourcesContextValue {
  open: boolean
  onOpenChange: (open: boolean) => void
  count: number
}

const SourcesContext = createContext<SourcesContextValue | null>(null)

const useSources = (): SourcesContextValue => {
  const context = useContext(SourcesContext)
  if (!context) {
    throw new Error('Sources components must be used within Sources')
  }
  return context
}

export type SourcesProps = ComponentProps<'div'> & {
  count: number
}

export const Sources = ({ count, className, children, ...props }: SourcesProps) => {
  const [open, onOpenChange] = useState(true)
  return (
    <SourcesContext.Provider value={{ open, onOpenChange, count }}>
      <div className={cn('flex flex-col gap-1 text-xs', className)} {...props}>
        {children}
      </div>
    </SourcesContext.Provider>
  )
}

export type SourcesTriggerProps = ComponentProps<'button'>

export const SourcesTrigger = ({ className, children, ...props }: SourcesTriggerProps) => {
  const { open, onOpenChange, count } = useSources()
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => onOpenChange(!open)}
      className={cn(
        'flex items-center gap-1.5 rounded px-1 py-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <Paperclip aria-hidden className="size-3.5" />
          <span>{count}</span>
          <ChevronDown
            aria-hidden
            className={cn('size-3.5 transition-transform', open && 'rotate-180')}
          />
        </>
      )}
    </button>
  )
}

export type SourcesContentProps = ComponentProps<'ul'>

export const SourcesContent = ({ className, children, ...props }: SourcesContentProps) => {
  const { open } = useSources()
  if (!open) return null
  return (
    <ul className={cn('flex flex-col gap-0.5 pl-5 text-muted-foreground', className)} {...props}>
      {children}
    </ul>
  )
}

export type SourceProps = ComponentProps<'a'>

export const Source = ({ href, title, className, children, ...props }: SourceProps) => (
  <li>
    <a
      href={href}
      className={cn(
        'inline-block max-w-full truncate hover:underline hover:underline-offset-4',
        className,
      )}
      {...props}
    >
      {children ?? title ?? href}
    </a>
  </li>
)
