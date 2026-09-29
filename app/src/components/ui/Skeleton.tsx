import { cn } from '@/utils/cn'

export function ProductSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("card-lux overflow-hidden", className)}>
      <div className="aspect-square w-full animate-pulse bg-ivory-2 dark:bg-noir-3" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 animate-pulse rounded-full bg-ivory-2 dark:bg-noir-3" />
        <div className="h-5 w-3/4 animate-pulse rounded-full bg-ivory-2 dark:bg-noir-3" />
        <div className="h-4 w-1/2 animate-pulse rounded-full bg-ivory-2 dark:bg-noir-3" />
      </div>
    </div>
  )
}

export function GridSkeleton({ count = 8, variant }: { count?: number; variant?: 'default' | 'shopee' }) {
  if (variant === 'shopee') {
    return (
      <div className="overflow-x-auto snap-x snap-mandatory pb-4 grid grid-cols-[repeat(2,280px)] gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))] sm:gap-5 lg:grid-cols-[repeat(4,minmax(0,1fr))] lg:gap-6 xl:grid-cols-[repeat(5,minmax(0,1fr))] xl:gap-6">
        {Array.from({ length: count }).map((_, i) => (
          <ProductSkeleton key={i} className="snap-center min-w-[280px] sm:min-w-0" />
        ))}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <ProductSkeleton key={i} />
      ))}
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
        <p className="text-sm tracking-widest text-stone-mid uppercase">Carregando</p>
      </div>
    </div>
  )
}

export function LoadingSpinner({ size = 'md', className = '' }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const sizes = { sm: 'h-6 w-6', md: 'h-10 w-10', lg: 'h-14 w-14' }
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className={`${sizes[size]} animate-spin rounded-full border-2 border-gold/30 border-t-gold`} />
    </div>
  )
}