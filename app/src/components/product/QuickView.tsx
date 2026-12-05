import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, Heart, ShoppingBag, X } from 'lucide-react'
import { useQuickViewStore } from '@/stores/quickView'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { useToastStore } from '@/stores/toast'
import { formatPrice } from '@/utils/format'
import { srcSetFor } from '@/data/images'
import { getProductImageFocus } from '@/lib/image-focus'
import { Badge } from '../ui/Badge'
import { FramedImage } from '../ui/FramedImage'
import { cn } from '@/utils/cn'

export function QuickView() {
  const { product, close } = useQuickViewStore()
  const addItem = useCartStore((s) => s.addItem)
  const favorites = useFavoritesStore()
  const showToast = useToastStore((s) => s.show)
  const navigate = useNavigate()

  useEffect(() => {
    if (!product) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [product, close])

  const onAdd = () => {
    if (!product) return
    if (product.stock <= 0) {
      showToast('Produto indisponível no momento.', 'error')
      return
    }
    addItem(product)
    close()
    showToast(`${product.name} adicionado ao carrinho`)
  }

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-noir/70 p-4 backdrop-blur-sm"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label={`Visualização rápida de ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative grid w-full max-w-2xl gap-5 overflow-hidden rounded-3xl border border-gold/20 bg-ivory p-5 shadow-2xl md:my-auto md:grid-cols-2 dark:bg-noir-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={close}
              className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-noir backdrop-blur transition-colors hover:bg-gold hover:text-noir dark:bg-noir-3/80 dark:text-ivory"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="product-media-surface relative aspect-[4/5] overflow-hidden rounded-2xl">
              <FramedImage
                src={product.thumbnail}
                alt={product.name}
                focus={getProductImageFocus(product)}
                blend
                srcSet={srcSetFor(product.thumbnail)}
                sizes="(min-width: 768px) 45vw, 90vw"
              />
              {product.badge && (
                <div className="pointer-events-none absolute top-3 left-3">
                  <Badge badge={product.badge} />
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center gap-3">
              <p className="text-[10px] font-medium tracking-[0.25em] text-stone-mid uppercase">
                {product.category} · {product.subcategory}
              </p>
              <h3 className="font-display text-xl font-medium text-noir dark:text-ivory">{product.name}</h3>
              <p className="text-sm leading-relaxed text-stone-mid dark:text-stone-soft">{product.shortDescription}</p>
              <div className="flex items-baseline gap-3">
                <span className="text-xl font-semibold text-gold">{formatPrice(product.price)}</span>
                {product.compareAtPrice && (
                  <span className="text-sm text-stone-mid line-through">{formatPrice(product.compareAtPrice)}</span>
                )}
              </div>
              <p className="text-xs text-stone-mid">
                {product.stock > 0 ? `${product.stock} unidades disponíveis` : 'Produto indisponível'}
              </p>

              <div className="mt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onAdd}
                  disabled={product.stock <= 0}
                  className="btn-gold flex-1"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
                  Adicionar ao carrinho
                </button>
                <button
                  type="button"
                  onClick={() => {
                    favorites.toggle(product)
                    showToast(
                      favorites.has(product.id) ? 'Adicionado aos favoritos' : 'Removido dos favoritos',
                      'info',
                    )
                  }}
                  aria-pressed={favorites.has(product.id)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border hairline text-noir transition-all hover:border-gold hover:text-gold dark:text-ivory"
                  aria-label="Favoritar"
                >
                  <Heart
                    className={cn('h-5 w-5', favorites.has(product.id) && 'fill-gold text-gold')}
                    strokeWidth={1.75}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  close()
                  navigate(`/produto/${product.slug}`)
                }}
                className="flex items-center gap-2 text-sm font-medium text-gold transition-opacity hover:opacity-80"
              >
                <Eye className="h-4 w-4" strokeWidth={1.75} />
                Ver página completa
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}