import { useTranslations } from 'next-intl'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

/**
 * Marks content that is not real yet. `placeholder` labels sample content or
 * data; `soon` labels links to pages that are not built yet. Remove the badge
 * together with the placeholder it marks.
 */
export function PlaceholderBadge({
  kind = 'placeholder',
  className,
}: {
  kind?: 'placeholder' | 'soon'
  className?: string
}) {
  const t = useTranslations('placeholder')

  return (
    <Badge
      variant="outline"
      title={kind === 'soon' ? t('soonHint') : undefined}
      className={cn(
        'border-dashed border-current px-1.5 py-0 text-[0.65rem] font-semibold tracking-wide text-inherit uppercase opacity-80',
        className,
      )}
    >
      {kind === 'soon' ? t('soon') : t('label')}
    </Badge>
  )
}
