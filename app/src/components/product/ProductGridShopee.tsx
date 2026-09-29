import { motion, useReducedMotion } from 'motion/react'
import type { Product } from '@/types'
import { ProductCardShopee } from './ProductCardShopee'
import { GridSkeleton } from '../ui/Skeleton'
import { cn } from '@/utils/cn'

interface ProductGridShopeeProps {
  products: Product[]
  loading?: boolean
  emptyMessage?: string
  sectionTitle?: string
  showScrollHint?: boolean
}

export function ProductGridShopee({
  products,
  loading,
  emptyMessage,
  sectionTitle,
  showScrollHint = true,
}: ProductGridShopeeProps) {
  const reduce = useReducedMotion()

  if (loading) return <GridSkeleton count={8} variant="shopee" />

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
    <section className="w-full" aria-labelledby={sectionTitle ? `section-${sectionTitle}` : undefined}>
      {sectionTitle && (
        <motion.h2
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          id={`section-${sectionTitle}`}
          className="mb-6 font-display text-2xl font-semibold text-noir dark:text-ivory flex items-center justify-between"
        >
          {sectionTitle}
        </motion.h2>
      )}

      <div className="relative">
        <div
          className={cn(
            'overflow-x-auto snap-x snap-mandatory pb-4',
            'scrollbar-hide',
            '-mx-4 sm:mx-0 px-4 sm:px-0',
            'grid grid-cols-[repeat(2,280px)] gap-4',
            'sm:grid-cols-[repeat(2,minmax(0,1fr))] sm:gap-5',
            'lg:grid-cols-[repeat(4,minmax(0,1fr))] lg:gap-6',
            'xl:grid-cols-[repeat(5,minmax(0,1fr))] xl:gap-6',
          )}
          role="list"
          aria-label={sectionTitle ? `Produtos: ${sectionTitle}` : 'Lista de produtos'}
        >
          {products.map((product, index) => (
            <motion.article
              key={product.id}
              initial={reduce ? false : { opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: (index % 10) * 0.05, ease: [0.16, 1, 0.3, 1] }}
              viewport={{ once: true, amount: 0.1 }}
              style={{ scrollSnapAlign: 'center' }}
              className="snap-center min-w-[280px] sm:min-w-0"
              role="listitem"
            >
              <ProductCardShopee product={product} index={index} />
            </motion.article>
          ))}
        </div>

        {showScrollHint && (
          <>
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-16 z-10 bg-gradient-to-r from-ivory via-ivory/80 to-transparent dark:from-noir dark:via-noir/80 dark:to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-16 z-10 bg-gradient-to-l from-ivory via-ivory/80 to-transparent dark:from-noir dark:via-noir/80 dark:to-transparent"
              aria-hidden="true"
            />
          </>
        )}
      </div>
    </section>
  )
}

export function ProductGridShopeeDesktop({
  products,
  loading,
  emptyMessage,
}: {
  products: Product[]
  loading?: boolean
  emptyMessage?: string
}) {
  const reduce = useReducedMotion()

  if (loading) return <GridSkeleton count={12} variant="shopee" />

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
    <div
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5 xl:grid-cols-5 xl:gap-5"
      role="list"
      aria-label="Produtos"
    >
      {products.map((product, index) => (
        <motion.article
          key={product.id}
          initial={reduce ? false : { opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: (index % 12) * 0.04, ease: [0.16, 1, 0.3, 1] }}
          viewport={{ once: true, amount: 0.1 }}
          role="listitem"
        >
          <ProductCardShopee product={product} index={index} compact />
        </motion.article>
      ))}
    </div>
  )
}