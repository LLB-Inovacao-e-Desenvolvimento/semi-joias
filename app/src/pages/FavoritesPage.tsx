import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppStore } from '@/stores/app'
import { useFavoritesStore } from '@/stores/favorites'
import { ProductGrid } from '@/components/product/ProductGrid'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'

export function FavoritesPage() {
  usePageMeta('Meus favoritos', 'Suas peças favoritas salvas em um só lugar.')
  const ids = useFavoritesStore((s) => s.ids)
  const { products: storeProducts, hydrateCatalog } = useAppStore()
  const reduce = useReducedMotion()

  useEffect(() => {
    void hydrateCatalog()
  }, [hydrateCatalog])
  const favorites = storeProducts.filter((p) => ids.includes(p.id))

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-stone-mid hover:text-gold transition-colors mb-4"
          aria-label="Voltar ao início"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Voltar
        </Link>
        <p className="eyebrow">Sua seleção</p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
          Meus favoritos
        </h1>
        <p className="mt-3 text-sm text-stone-mid">
          {favorites.length} {favorites.length === 1 ? 'peça guardada' : 'peças guardadas'}
        </p>
      </motion.div>

      {favorites.length === 0 ? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border hairline text-gold">
            <Heart className="h-7 w-7" strokeWidth={1.5} />
          </span>
          <p className="font-display text-xl text-noir dark:text-ivory">
            Você ainda não favoritou nenhuma peça
          </p>
          <p className="max-w-sm text-sm text-stone-mid">
            Toque no coração dos produtos que você ama para encontrá-los aqui.
          </p>
          <Button to="/catalogo" className="mt-4">
            Explorar catálogo
          </Button>
        </div>
      ) : (
        <ProductGrid products={favorites} />
      )}
    </div>
  )
}

export default FavoritesPage