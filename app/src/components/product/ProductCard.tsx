import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Eye, Heart, RotateCcw, ShoppingBag } from 'lucide-react'
import type { Product } from '@/types'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { useQuickViewStore } from '@/stores/quickView'
import { useReviewsStore } from '@/stores/reviews'
import { useToastStore } from '@/stores/toast'
import { formatPrice } from '@/utils/format'
import { productThumbSrcSet } from '@/data/images'
import { Badge } from '../ui/Badge'
import { Stars } from '../ui/Stars'
import { cn } from '@/utils/cn'

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const navigate = useNavigate()
  const addItem = useCartStore((s) => s.addItem)
  const favorites = useFavoritesStore()
  const openQuickView = useQuickViewStore((s) => s.open)
  const showToast = useToastStore((s) => s.show)
  const reduce = useReducedMotion()
  const { averageFor } = useReviewsStore()
  const { avg, count } = averageFor(product.id)

  const isFavorite = favorites.has(product.id)
  const hasSecondImage = product.images.length > 1

  const onAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (product.stock <= 0) {
      showToast('Produto indisponível no momento.', 'error')
      return
    }
    addItem(product)
    showToast(`${product.name} adicionado ao carrinho`)
  }

  const onFavorite = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    favorites.toggle(product)
    showToast(isFavorite ? 'Removido dos favoritos' : 'Adicionado aos favoritos', 'info')
  }

  const onQuickView = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    openQuickView(product)
  }

  const onView3D = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    navigate(`/?view3d=${product.id}`)
  }

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay: (index % 4) * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="group relative cursor-pointer overflow-hidden rounded-2xl border hairline bg-white/70 shadow-[0_2px_20px_rgba(13,13,13,0.05)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1.5 hover:border-gold/40 hover:shadow-[0_16px_50px_rgba(13,13,13,0.12)] dark:bg-noir-2/70 dark:hover:shadow-[0_16px_50px_rgba(0,0,0,0.55)]"
    >
      <div className="relative aspect-square overflow-hidden">
        <button
          type="button"
          onClick={onView3D}
          aria-label={`Ver ${product.name} em 3D na página inicial`}
          className="absolute inset-0 z-[1] cursor-pointer"
        >
          <img
            src={product.thumbnail}
            alt={product.name}
            loading="lazy"
            srcSet={productThumbSrcSet(product.slug)}
            sizes="(min-width: 1024px) 250px, (min-width: 640px) 30vw, 45vw"
            className={cn(
              'h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.06]',
              hasSecondImage && 'group-hover:opacity-0',
            )}
          />
          {hasSecondImage && (
            <img
              src={product.images[1]}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.06] group-hover:opacity-100"
            />
          )}
        </button>

        <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center opacity-90 transition-all duration-300 group-hover:opacity-100">
          <span className="flex items-center gap-1.5 rounded-full border border-gold/50 bg-noir/75 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-ivory backdrop-blur transition-transform duration-300 group-hover:scale-105 dark:bg-noir-3/90">
            <RotateCcw className="h-3 w-3 text-gold" strokeWidth={2} />
            Ver em 3D
          </span>
        </div>

        {product.badge && (
          <div className="absolute top-3 left-3">
            <Badge badge={product.badge} />
          </div>
        )}

        {product.stock <= 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-noir/60 backdrop-blur-[2px]">
            <span className="rounded-full border border-gold/50 px-4 py-1.5 text-xs tracking-widest text-gold uppercase">
              Indisponível
            </span>
          </div>
        )}

        <div className="absolute top-3 right-3 z-[2] flex flex-col gap-2">
          <button
            type="button"
            onClick={onFavorite}
            aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            aria-pressed={isFavorite}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-noir shadow-sm backdrop-blur transition-all duration-300 hover:scale-110 active:scale-95 dark:bg-noir-3/85 dark:text-ivory"
          >
            <motion.span
              key={String(isFavorite)}
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18 }}
            >
              <Heart
                className={cn('h-3.5 w-3.5', isFavorite && 'fill-gold text-gold')}
                strokeWidth={1.75}
              />
            </motion.span>
          </button>
          <button
            type="button"
            onClick={onQuickView}
            aria-label="Visualização rápida"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-noir shadow-sm backdrop-blur transition-all duration-300 hover:scale-110 active:scale-95 dark:bg-noir-3/85 dark:text-ivory"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="absolute inset-x-3 bottom-3 z-[2] translate-y-0 opacity-100 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] md:translate-y-12 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
          <button
            type="button"
            onClick={onAdd}
            disabled={product.stock <= 0}
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-noir/85 py-2 text-[10px] font-medium tracking-wide text-ivory backdrop-blur transition-colors hover:bg-gold hover:text-noir disabled:pointer-events-none disabled:opacity-50 dark:bg-ivory/90 dark:text-noir dark:hover:bg-gold"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
            {product.stock > 0 ? 'Adicionar ao carrinho' : 'Indisponível'}
          </button>
        </div>
      </div>

      <div className="p-3">
        <p className="text-[9px] font-medium tracking-[0.18em] text-stone-mid uppercase dark:text-stone-soft">
          {product.subcategory}
        </p>
        <Link
          to={`/produto/${product.slug}`}
          className="mt-1 block font-display text-sm font-medium text-noir transition-colors hover:text-gold dark:text-ivory"
        >
          {product.name}
        </Link>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-mid dark:text-stone-soft">
          {product.shortDescription}
        </p>
        {count > 0 && (
          <div className="mt-1 flex items-center gap-1.5">
            <Stars value={avg} starClass="h-3 w-3" />
            <span className="text-[10px] text-stone-mid">({count})</span>
          </div>
        )}
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-sm font-semibold text-gold">{formatPrice(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-[10px] text-stone-mid line-through dark:text-stone-soft">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  )
}