import { useMemo, useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useAppStore } from '@/stores/app'
import { ProductGrid } from '@/components/product/ProductGrid'
import { usePageMeta } from '@/hooks/usePageMeta'

export function NewsPage() {
  usePageMeta('Novidades', 'As peças recém-chegadas da nossa coleção.')
  const { products: storeProducts, hydrateCatalog } = useAppStore()
  const reduce = useReducedMotion()

  useEffect(() => {
    void hydrateCatalog()
  }, [hydrateCatalog])
  const news = useMemo(() =>
    [...storeProducts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8),
    [storeProducts]
  )

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">


      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10"
      >
        <p className="eyebrow">Recém-chegados</p>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
          Novidades
        </h1>
        <p className="mt-3 text-sm text-stone-mid">
          As peças mais recentes da nossa coleção.
        </p>
      </motion.div>
      <ProductGrid products={news} fullBleedPhoto />
    </div>
  )
}

export function OffersPage() {
  usePageMeta('Ofertas da semana', 'Preços especiais por tempo limitado.')
  const { products: storeProducts, hydrateCatalog } = useAppStore()
  const reduce = useReducedMotion()

  useEffect(() => {
    void hydrateCatalog()
  }, [hydrateCatalog])
  const offers = useMemo(() =>
    storeProducts.filter((p) => p.promotion),
    [storeProducts]
  )

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">


      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10"
      >
        <p className="eyebrow">Imperdível</p>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
          Ofertas da semana
        </h1>
        <p className="mt-3 text-sm text-stone-mid">
          Preços especiais por tempo limitado.
        </p>
      </motion.div>
      <ProductGrid products={offers} fullBleedPhoto />
    </div>
  )
}

export default NewsPage