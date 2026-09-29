import type { Badge as BadgeType } from '@/types'
import { cn } from '@/utils/cn'

const BADGE_STYLES: Record<BadgeType, string> = {
  NOVO: 'bg-emerald-600 text-white',
  'MAIS VENDIDO': 'bg-gold text-noir',
  EXCLUSIVO: 'bg-noir text-gold-light',
  OFERTA: 'bg-red-600 text-white',
  'ULTIMAS UNIDADES': 'bg-orange-600 text-white',
}

const VARIANT_STYLES: Record<string, string> = {
  default: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  outline: 'border border-stone-300 text-stone-700 dark:border-stone-600 dark:text-stone-300',
  gold: 'bg-gold/10 text-gold dark:bg-gold/20 dark:text-gold-light border border-gold/20',
  ghost: 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800',
  dark: 'bg-noir text-ivory dark:bg-ivory dark:text-noir',
  success: 'bg-emerald-600 text-white',
  error: 'bg-red-600 text-white',
  warning: 'bg-amber-600 text-white',
  info: 'bg-blue-600 text-white',
  promo: 'bg-rose-600 text-white',
  secondary: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400',
}

const SIZE_CLASSES: Record<string, string> = {
  xs: 'px-2 py-0.5 text-[9px]',
  sm: 'px-2.5 py-1 text-[10px]',
  md: 'px-3 py-1 text-[11px]',
  lg: 'px-4 py-1.5 text-[12px]',
}

interface BadgeProps {
  badge?: BadgeType
  variant?: keyof typeof VARIANT_STYLES
  size?: keyof typeof SIZE_CLASSES
  className?: string
  children?: React.ReactNode
}

export function Badge({ 
  badge, 
  variant = 'default', 
  size = 'sm', 
  className, 
  children 
}: BadgeProps) {
  const styleClass = badge ? BADGE_STYLES[badge] : VARIANT_STYLES[variant] || VARIANT_STYLES.default
  const content = badge ? badge : children

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-bold uppercase tracking-wider',
        styleClass,
        SIZE_CLASSES[size],
        className,
      )}
    >
      {content}
    </span>
  )
}