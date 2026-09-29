import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Heart, Eye, RotateCcw, ShoppingBag, Star } from 'lucide-react'
import type { Product } from '@/types'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { useQuickViewStore } from '@/stores/quickView'
import { useToastStore } from '@/stores/toast'
import { useReviewsStore } from '@/stores/reviews'
import { formatPrice } from '@/utils/format'
import { productThumbSrcSet } from '@/data/images'
import { Badge } from '../ui/Badge'
import { cn } from '@/utils/cn'

interface ProductCardShopeeProps {
  product: Product
  index?: number
  compact?: boolean
}

export function ProductCardShopee({ product, index = 0, compact = false }: ProductCardShopeeProps) {
  const navigate = useNavigate()
  const addItem = useCartStore((s) => s.addItem)
  const favorites = useFavoritesStore()
  const openQuickView = useQuickViewStore((s) => s.open)
  const showToast = useToastStore((s) => s.show)
  const reduce = useReducedMotion()
  const { averageFor } = useReviewsStore.getState()
  const { count } = averageFor(product.id)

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

  const imageScale = compact ? 1.04 : 1.06

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: (index % 10) * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-2xl border hairline bg-white/70 shadow-[0_2px_16px_rgba(13,13,13,0.04)]',
        'transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
        'hover:-translate-y-1 hover:border-gold/40 hover:shadow-[0_12px_40px_rgba(13,13,13,0.1)]',
        'dark:bg-noir-2/70 dark:hover:shadow-[0_12px_40px_rgba(0,0,0,0.45)]',
        compact && 'min-h-[320px]'
      )}
    >
      <Link
        to={`/produto/${product.slug}`}
        className="block"
        aria-label={`Ver detalhes de ${product.name}`}
      >
        <div className={cn('relative aspect-[3/4] overflow-hidden', compact && 'aspect-[4/5]')}>
          <img
            src={product.thumbnail}
            alt={product.name}
            loading="lazy"
            srcSet={productThumbSrcSet(product.slug)}
            sizes={compact ? '(min-width: 1280px) 220px, (min-width: 1024px) 240px, (min-width: 640px) 160px, 140px' : '(min-width: 1280px) 280px, (min-width: 1024px) 300px, (min-width: 640px) 180px, 160px'}
            className={cn(
              'h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]',
              `group-hover:scale-[${imageScale}]`,
              hasSecondImage && 'group-hover:opacity-0',
            )}
          />
          {hasSecondImage && (
            <img
              src={product.images[1]}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className={cn(
                'absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]',
                `group-hover:scale-[${imageScale}] group-hover:opacity-100`,
              )}
            />
          )}

          <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="flex items-center gap-1.5 rounded-full border border-gold/50 bg-noir/75 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-ivory backdrop-blur">
              <RotateCcw className="h-3 w-3 text-gold" strokeWidth={2} />
              Ver em 3D
            </span>
          </div>

          {product.badge && (
            <div className="absolute top-2 left-2 z-10">
              <Badge badge={product.badge} size={compact ? 'xs' : 'sm'} />
            </div>
          )}

          {product.stock <= 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-noir/60 backdrop-blur-[2px] z-10">
              <span className="rounded-full border border-gold/50 px-3 py-1 text-[10px] tracking-widest text-gold uppercase">
                Indisponível
              </span>
            </div>
          )}

          <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onFavorite}
              aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              aria-pressed={isFavorite}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-noir shadow-sm backdrop-blur transition-all duration-300 hover:scale-110 active:scale-95 dark:bg-noir-3/85 dark:text-ivory"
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
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-noir shadow-sm backdrop-blur transition-all duration-300 hover:scale-110 active:scale-95 dark:bg-noir-3/85 dark:text-ivory"
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="absolute inset-x-2 bottom-2 z-10 translate-y-0 opacity-100 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] md:translate-y-full md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
            <button
              type="button"
              onClick={onAdd}
              disabled={product.stock <= 0}
              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-noir/85 py-2 text-[10px] font-medium tracking-wide text-ivory backdrop-blur transition-colors hover:bg-gold hover:text-noir disabled:pointer-events-none disabled:opacity-50 dark:bg-ivory/90 dark:text-noir dark:hover:bg-gold"
            >
              <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
              {product.stock > 0 ? 'Adicionar' : 'Indisponível'}
            </button>
          </div>
        </div>
      </Link>

      <div className={cn('p-3', compact && 'p-2')}>
        <p className={cn('text-[9px] font-medium tracking-[0.18em] text-stone-mid uppercase dark:text-stone-soft', compact && 'text-[8px]')}>
          {product.subcategory}
        </p>
        <Link
          to={`/produto/${product.slug}`}
          className={cn('mt-1 block font-display text-sm font-medium text-noir transition-colors hover:text-gold dark:text-ivory line-clamp-1', compact && 'text-[12px]')}
        >
          {product.name}
        </Link>
        <p className={cn('mt-1 line-clamp-2 text-xs leading-relaxed text-stone-mid dark:text-stone-soft', compact && 'text-[10px] line-clamp-1')}>
          {product.shortDescription}
        </p>
        {(count > 0 || product.bestSeller) && (
          <div className={cn('mt-1.5 flex items-center gap-1.5', compact && 'gap-1')}>
            <Star className={cn('h-3 w-3 fill-gold text-gold', compact && 'h-2.5 w-2.5')} strokeWidth={1.75} />
            <span className={cn('text-[10px] text-stone-mid', compact && 'text-[9px]')}>
              {count > 0 ? `(${count})` : product.bestSeller ? 'Mais vendido' : ''}
            </span>
          </div>
        )}
        <div className={cn('mt-2 flex items-baseline gap-2', compact && 'mt-1.5 gap-1.5')}>
          <span className={cn('text-sm font-semibold text-gold', compact && 'text-[13px]')}>
            {formatPrice(product.price)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className={cn('text-[10px] text-stone-mid line-through dark:text-stone-soft', compact && 'text-[9px]')}>
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
          {product.discount && product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className={cn('flex h-5 items-center justify-center rounded-full bg-red/10 px-1.5 text-[9px] font-bold text-red', compact && 'h-4 text-[8px] px-1')}>
              -{product.discount}%
            </span>
          )}
        </div>
      </div>
    </motion.article>
  )
}