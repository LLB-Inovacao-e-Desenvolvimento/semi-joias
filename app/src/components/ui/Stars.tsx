import { Star } from 'lucide-react'
import { cn } from '@/utils/cn'

export function Stars({
  value,
  className,
  starClass = 'h-3.5 w-3.5',
}: {
  value: number
  className?: string
  starClass?: string
}) {
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={`${value.toFixed(1)} de 5 estrelas`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            starClass,
            i < Math.round(value) ? 'fill-gold text-gold' : 'text-stone-mid/40',
          )}
          strokeWidth={1.5}
        />
      ))}
    </span>
  )
}