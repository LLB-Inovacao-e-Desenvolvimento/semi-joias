import type { Product } from '@/types'
import { ProductCard } from './ProductCard'
import { GridSkeleton } from '../ui/Skeleton'

export function ProductGrid({
  products,
  loading,
  emptyMessage,
  fullBleedPhoto = false,
}: {
  products: Product[]
  loading?: boolean
  emptyMessage?: string
  fullBleedPhoto?: boolean
}) {
  if (loading) return <GridSkeleton />

  if (products.length === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border hairline p-10 text-center">
        <p className="font-display text-xl text-noir dark:text-ivory">
          {emptyMessage ?? 'Não encontramos produtos para sua busca.'}
        </p>
        <p className="text-sm text-stone-mid">Tente ajustar os filtros ou buscar por outra palavra.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} index={i} fullBleedPhoto={fullBleedPhoto} />
      ))}
    </div>
  )
}