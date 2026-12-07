import { motion, useReducedMotion } from 'motion/react'
import type { Product } from '@/types'
import { ProductCard } from './ProductCard'
import { GridSkeleton } from '../ui/Skeleton'
import { cn } from '@/utils/cn'

interface ProductGridShopeeProps {
  products: Product[]
  loading?: boolean
  emptyMessage?: string
  sectionTitle?: string
  showScrollHint?: boolean
  fullBleedPhoto?: boolean
}

function EmptyGrid({ emptyMessage }: { emptyMessage?: string }) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border hairline p-10 text-center">
      <p className="font-display text-xl text-noir dark:text-ivory">
        {emptyMessage ?? 'Não encontramos produtos para sua busca.'}
      </p>
      <p className="text-sm text-stone-mid">Tente ajustar os filtros ou buscar por outra palavra.</p>
    </div>
  )
}

export function ProductGridShopee({
  products,
  loading,
  emptyMessage,
  sectionTitle,
  fullBleedPhoto = false,
}: ProductGridShopeeProps) {
  const reduce = useReducedMotion()

  if (loading) return <GridSkeleton count={8} variant="shopee" />
  if (products.length === 0) return <EmptyGrid emptyMessage={emptyMessage} />

  return (
    <section className="w-full" aria-labelledby={sectionTitle ? `section-${sectionTitle}` : undefined}>
      {sectionTitle && (
        <motion.h2
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          id={`section-${sectionTitle}`}
          className="mb-6 flex items-center justify-between font-display text-2xl font-semibold text-noir dark:text-ivory"
        >
          {sectionTitle}
        </motion.h2>
      )}

      <div className="relative">
        <div
          className={cn(
            'grid grid-cols-2 gap-3',
            'sm:grid-cols-3 sm:gap-4',
            'lg:grid-cols-4 lg:gap-6',
            'xl:grid-cols-5 xl:gap-6',
          )}
          role="list"
          aria-label={sectionTitle ? `Produtos: ${sectionTitle}` : 'Lista de produtos'}
        >
          {products.map((product, index) => (
            <div key={product.id} role="listitem" className="min-w-0">
              <ProductCard
                product={product}
                index={index}
                compact
                entrance="mount"
                fullBleedPhoto={fullBleedPhoto}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
