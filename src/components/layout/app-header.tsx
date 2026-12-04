import { headers } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import Link from 'next/link'
import { ShieldCheck, Sparkles } from 'lucide-react'

import { LanguageSwitcher } from '@/components/locale/language-switcher'
import { SignInLink, SignOutButton } from '@/components/auth/session-controls'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/server/auth'
import { APP_NAME } from '@/lib/site'

/**
 * Server-rendered learner header. Identity comes from the application auth
 * boundary; visibility of the admin link is a UI affordance only, real
 * authorization is enforced server-side.
 */
export async function AppHeader() {
  const [user, t] = await Promise.all([getCurrentUser(await headers()), getTranslations('nav')])

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-sidebar px-1.5">
            <Image
              src="/brand/skolead-mark.png"
              alt=""
              width={256}
              height={128}
              className="w-full"
            />
          </span>
          <span className="hidden sm:inline">{APP_NAME}</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/home">{t('home')}</Link>
          </Button>
          {user ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/chat">
                <Sparkles aria-hidden />
                <span className="hidden sm:inline">{t('chat')}</span>
              </Link>
            </Button>
          ) : null}
          {user?.role === 'admin' ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin">
                <ShieldCheck aria-hidden />
                <span className="hidden sm:inline">{t('admin')}</span>
              </Link>
            </Button>
          ) : null}

          <div className="mx-1 hidden h-6 w-px bg-border sm:mx-2 sm:block" />

          <LanguageSwitcher />
          {user ? <SignOutButton /> : <SignInLink />}
        </nav>
      </div>
    </header>
  )
}
