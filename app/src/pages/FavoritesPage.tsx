import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAppStore } from '@/stores/app'
import { useFavoritesStore } from '@/stores/favorites'
import { ProductGridShopee } from '@/components/product/ProductGridShopee'
import { Button } from '@/components/ui/Button'
import { GridSkeleton } from '@/components/ui/Skeleton'
import { usePageMeta } from '@/hooks/usePageMeta'

export function FavoritesPage() {
  usePageMeta('Meus favoritos', 'Suas peças favoritas salvas em um só lugar.')
  const ids = useFavoritesStore((s) => s.ids)
  const { products: storeProducts, hydrateCatalog } = useAppStore()
  const reduce = useReducedMotion()

  // Evita o "pisca" do estado vazio: com favoritos salvos e catalogo ainda
  // vindo da API, mostramos esqueletos em vez de "nenhuma peca guardada".
  const [catalogPending, setCatalogPending] = useState(
    ids.length > 0 && storeProducts.length === 0,
  )

  useEffect(() => {
    let active = true
    void hydrateCatalog().finally(() => {
      if (active) setCatalogPending(false)
    })
    return () => {
      active = false
    }
  }, [hydrateCatalog])

  const favorites = storeProducts.filter((p) => ids.includes(p.id))
  const waitingForCatalog = catalogPending && ids.length > 0 && favorites.length === 0
  const savedCount = waitingForCatalog ? ids.length : favorites.length

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8"
      >
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-stone-mid transition-colors hover:text-gold"
            aria-label="Voltar ao início"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Voltar
          </Link>
        </div>
        <p className="eyebrow">Sua seleção</p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
          Meus favoritos
        </h1>
        <p className="mt-3 text-sm text-stone-mid">
          {savedCount} {savedCount === 1 ? 'peça guardada' : 'peças guardadas'}
        </p>
      </motion.div>

      {waitingForCatalog ? (
        <GridSkeleton count={Math.min(ids.length, 8)} variant="shopee" />
      ) : favorites.length === 0 ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto max-w-2xl overflow-hidden rounded-3xl border hairline bg-ivory-2/50 px-6 py-16 text-center dark:bg-noir-2/50 md:py-20"
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-gold/10 to-transparent"
            aria-hidden
          />
          <div className="relative flex flex-col items-center gap-5">
            <span className="flex h-20 w-20 items-center justify-center rounded-full border border-gold/30 bg-white/60 text-gold shadow-[0_10px_30px_rgba(0,0,0,0.04)] dark:bg-noir/30">
              <Heart className="h-8 w-8" strokeWidth={1.25} />
            </span>
            <div className="space-y-2">
              <p className="font-display text-2xl text-noir dark:text-ivory">
                Nenhuma peça guardada ainda
              </p>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-stone-mid dark:text-stone-soft">
                Toque no coração dos produtos que você ama para encontrá-los aqui.
              </p>
            </div>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <Button to="/catalogo">Explorar catálogo</Button>
              <Button to="/novidades" variant="outline">
                Ver novidades
              </Button>
            </div>
          </div>
        </motion.div>
      ) : (
        <ProductGridShopee products={favorites} fullBleedPhoto />
      )}
    </div>
  )
}

export default FavoritesPage
