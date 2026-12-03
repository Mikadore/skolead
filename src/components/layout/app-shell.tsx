'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Menu } from 'lucide-react'

import { AppSidebar, type AppSidebarProps } from '@/components/layout/app-sidebar'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { APP_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'

/** Ignore scroll jitter smaller than this many pixels. */
const SCROLL_THRESHOLD = 8

/**
 * True while the user scrolls down (past the top of the page), false as soon
 * as they scroll up again.
 */
function useHiddenOnScrollDown(): boolean {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let lastY = window.scrollY

    function onScroll() {
      const y = window.scrollY
      if (Math.abs(y - lastY) < SCROLL_THRESHOLD) return
      // Always show the bar near the top of the page.
      setHidden(y > lastY && y > 64)
      lastY = y
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return hidden
}

/** Tailwind's `lg` breakpoint, where the fixed sidebar replaces the drawer. */
const DESKTOP_QUERY = '(min-width: 64rem)'

/**
 * Page frame with the app sidebar: a fixed column on large screens and up.
 * On narrower screens a top bar (hidden while scrolling down) opens the sidebar
 * in a sheet.
 */
export function AppShell({
  children,
  ...sidebarProps
}: AppSidebarProps & { children: React.ReactNode }) {
  const t = useTranslations('sidebar')
  const [open, setOpen] = useState(false)
  const scrolledAway = useHiddenOnScrollDown()

  // The drawer is portalled, so CSS breakpoints cannot hide it (e.g. on rotation).
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY)
    function onChange() {
      if (desktop.matches) setOpen(false)
    }
    desktop.addEventListener('change', onChange)
    return () => desktop.removeEventListener('change', onChange)
  }, [])

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 lg:block">
        <AppSidebar {...sidebarProps} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'sticky top-0 z-40 flex items-center justify-between gap-2 bg-sidebar py-2 pr-4 pl-2 text-sidebar-foreground transition-transform duration-300 has-focus-visible:translate-y-0 motion-reduce:transition-none lg:hidden',
            scrolledAway && !open && '-translate-y-full',
          )}
        >
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('openMenu')}
                className="hover:bg-sidebar-accent hover:text-sidebar-foreground"
              >
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              closeLabel={t('closeMenu')}
              className="w-72 max-w-[85vw] gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
            >
              <SheetTitle className="sr-only">{t('menu')}</SheetTitle>
              <AppSidebar {...sidebarProps} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="truncate font-semibold tracking-tight">{APP_NAME}</span>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}
