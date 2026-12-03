import { getTranslations } from 'next-intl/server'

/** Minimal learner footer with the required review note. */
export async function AppFooter() {
  const tApp = await getTranslations('app')

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>{tApp('footerNote')}</p>
        <p>{tApp('tagline')}</p>
      </div>
    </footer>
  )
}
