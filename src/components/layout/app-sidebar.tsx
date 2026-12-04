'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  BookOpen,
  Calendar,
  House,
  LogOut,
  Network,
  PenLine,
  Search,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'

import { useSignOut } from '@/components/auth/use-sign-out'
import { LanguageSwitcher } from '@/components/locale/language-switcher'
import { PlaceholderBadge } from '@/components/placeholder-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import type { AuthenticatedUser } from '@/server/auth'
import { BRAND_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'

type NavKey = 'home' | 'learn' | 'topicMap' | 'timeline' | 'myTeam' | 'knowledgeBase'

interface NavItem {
  key: NavKey
  href: string
  icon: LucideIcon
  /** The page does not exist yet; the link is labelled "Soon". */
  soon?: boolean
}

const mainNav: NavItem[] = [
  { key: 'home', href: '/home', icon: House },
  { key: 'learn', href: '/learn', icon: BookOpen },
  { key: 'topicMap', href: '/topic-map', icon: Network, soon: true },
  { key: 'timeline', href: '/timeline', icon: Calendar, soon: true },
  { key: 'myTeam', href: '/team', icon: Users },
  { key: 'knowledgeBase', href: '/knowledge-base', icon: Search },
]

const lessonStudioHref = '/studio'

export interface AppSidebarProps {
  user: Pick<AuthenticatedUser, 'email' | 'name' | 'role'>
  className?: string
  /** Called when a link is followed, e.g. to close the mobile menu. */
  onNavigate?: () => void
}

function initials(user: AppSidebarProps['user']): string {
  const source = user.name?.trim() || user.email.split('@')[0]
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2)
  return letters.toUpperCase()
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function SidebarLink({
  href,
  icon: Icon,
  label,
  active,
  onNavigate,
  children,
}: {
  href: string
  icon: LucideIcon
  label: string
  active: boolean
  onNavigate?: () => void
  children?: React.ReactNode
}) {
  return (
    <Button
      asChild
      variant="ghost"
      className={cn(
        'h-11 w-full justify-start gap-3 rounded-xl px-3 text-[0.95rem] font-medium [&_svg:not([class*=size-])]:size-5',
        active
          ? 'bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground'
          : 'text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
      )}
    >
      <Link href={href} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
        <Icon aria-hidden />
        <span className="flex-1 text-left">{label}</span>
        {children}
      </Link>
    </Button>
  )
}

/** White ŠkoLead mark and wordmark; for dark (emerald) backgrounds only. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <Image
        src="/brand/skolead-mark.png"
        alt=""
        width={256}
        height={128}
        priority
        className="h-5 w-auto"
      />
      <Image
        src="/brand/skolead-wordmark.png"
        alt={BRAND_NAME}
        width={729}
        height={120}
        priority
        className="h-[1.15rem] w-auto"
      />
    </span>
  )
}

/**
 * Main navigation for signed-in learner pages: brand, navigation, onboarding
 * current user, language and sign-out. Shared by every page in the `(app)`
 * route group through `AppShell`.
 *
 * "Lesson studio" is shown to administrators only; that is a UI affordance,
 * the studio itself must enforce access on the server.
 */
export function AppSidebar({ user, className, onNavigate }: AppSidebarProps) {
  const t = useTranslations('sidebar')
  const tNav = useTranslations('nav')
  // A full page load drops the router cache, so signed-in pages cannot be revisited.
  const { signOut, isPending } = useSignOut(() => window.location.replace('/login'))
  const pathname = usePathname()

  return (
    <div
      className={cn(
        'flex h-full flex-col gap-6 overflow-y-auto bg-sidebar px-5 py-6 text-sidebar-foreground',
        className,
      )}
    >
      {/*
        IMPORTANT TODO: `(app)` pages have no link back to `/` and none to `/admin`.
        Accepted while pages and navigation are redone; see README "IMPORTANT TODO".
      */}
      <Link href="/home" className="flex flex-col gap-2 px-1" onClick={onNavigate}>
        <BrandLogo />
        <span className="text-xs text-sidebar-foreground/70">{t('tagline')}</span>
      </Link>

      <nav aria-label={t('navLabel')} className="flex flex-col gap-1">
        {mainNav.map((item) => (
          <SidebarLink
            key={item.key}
            href={item.href}
            icon={item.icon}
            label={t(`nav.${item.key}`)}
            active={isActive(pathname, item.href)}
            onNavigate={onNavigate}
          >
            {item.soon ? <PlaceholderBadge kind="soon" /> : null}
          </SidebarLink>
        ))}

        <SidebarLink
          href="/chat"
          icon={Sparkles}
          label={tNav('chat')}
          active={isActive(pathname, '/chat')}
          onNavigate={onNavigate}
        />

        {user.role === 'admin' ? (
          <>
            <Separator className="my-3 bg-sidebar-border" />
            <SidebarLink
              href={lessonStudioHref}
              icon={PenLine}
              label={t('nav.lessonStudio')}
              active={isActive(pathname, lessonStudioHref)}
              onNavigate={onNavigate}
            >
              {/* The lesson studio page is not built yet. */}
              <PlaceholderBadge kind="soon" />
              <Badge className="border-transparent bg-sidebar-accent px-2 text-[0.65rem] font-semibold text-sidebar-foreground/80">
                {t('nav.hrBadge')}
              </Badge>
            </SidebarLink>
          </>
        ) : null}
      </nav>

      {/* Pinned to the bottom of the sidebar: profile, language and sign-out. */}
      <div className="mt-auto flex flex-col gap-4">
        <div className="flex items-center gap-3 px-1">
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sidebar-primary font-semibold text-sidebar-primary-foreground"
          >
            {initials(user)}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-semibold">{user.name || user.email}</span>
            <span className="truncate text-sm text-sidebar-foreground/70">
              {t(`roles.${user.role}`)}
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <LanguageSwitcher variant="sidebar" />
          <Button
            variant="outline"
            size="icon"
            aria-label={tNav('logout')}
            title={tNav('logout')}
            disabled={isPending}
            onClick={() => void signOut()}
            className="size-11 rounded-xl border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground dark:bg-transparent"
          >
            <LogOut aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  )
}
