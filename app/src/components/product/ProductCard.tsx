import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react'
import type { Product } from '@/types'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { useQuickViewStore } from '@/stores/quickView'
import { useReviewsStore } from '@/stores/reviews'
import { useToastStore } from '@/stores/toast'
import { formatPrice } from '@/utils/format'
import { srcSetFor } from '@/data/images'
import { getProductImageFocus } from '@/lib/image-focus'
import { Badge } from '../ui/Badge'
import { FramedImage } from '../ui/FramedImage'
import { cn } from '@/utils/cn'

interface ProductCardProps {
  product: Product
  index?: number
  /** Variante menor usada nas grades densas (catalogo/desktop). */
  compact?: boolean
  /**
   * `view`: anima ao entrar na viewport (grades com scroll).
   * `mount`: anima na montagem (grades que ja controlam a animacao).
   */
  entrance?: 'view' | 'mount'
  /** Preenche toda a area 4:5 do card, sem padding ou moldura na fotografia. */
  fullBleedPhoto?: boolean
}

const EASE = [0.16, 1, 0.3, 1] as const

/**
 * Card unico da vitrine.
 *
 * A altura e previsivel porque o artigo e uma coluna flex de altura cheia
 * (grade estica), a midia tem aspect-ratio fixo 4/5 e nome/descricao usam
 * line-clamp com altura minima reservada. O preco fica no rodape com
 * `mt-auto`, entao todos os cards da mesma linha alinham botoes e valores
 * mesmo quando a descricao e curta.
 */
export function ProductCard({
  product,
  index = 0,
  compact = false,
  entrance = 'view',
  fullBleedPhoto = false,
}: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem)
  const favorites = useFavoritesStore()
  const openQuickView = useQuickViewStore((s) => s.open)
  const showToast = useToastStore((s) => s.show)
  const reduce = useReducedMotion()
  const { averageFor } = useReviewsStore()
  const { avg, count } = averageFor(product.id)

  const isFavorite = favorites.has(product.id)
  const hasSecondImage = product.images.length > 1
  const focus = getProductImageFocus(product)
  const discount =
    product.discount && product.compareAtPrice && product.compareAtPrice > product.price
      ? product.discount
      : null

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

  const motionProps =
    entrance === 'mount'
      ? {
          initial: reduce ? false : { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay: (index % 10) * 0.04, ease: EASE },
        }
      : {
          initial: reduce ? false : { opacity: 0, y: 26 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.15 },
          transition: { duration: 0.55, delay: (index % 4) * 0.05, ease: EASE },
        }

  return (
    <motion.article
      {...motionProps}
      className={cn(
        'group relative flex h-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border hairline',
        'bg-white/70 shadow-[0_2px_18px_rgba(13,13,13,0.05)]',
        'transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
        'hover:-translate-y-1 hover:border-gold/40 hover:shadow-[0_14px_44px_rgba(13,13,13,0.12)]',
        'dark:bg-noir-2/70 dark:hover:shadow-[0_14px_44px_rgba(0,0,0,0.5)]',
      )}
    >
      <div className="relative aspect-[4/5] shrink-0 overflow-hidden">
        <Link
          to={`/produto/${product.slug}`}
          className="absolute inset-0 z-[1] block"
          aria-label={`Ver detalhes de ${product.name}`}
        >
          <FramedImage
            src={product.thumbnail}
            alt={product.name}
            secondarySrc={hasSecondImage ? product.images[1] : undefined}
            focus={focus}
            blend={!fullBleedPhoto}
            objectFit={fullBleedPhoto ? 'cover' : 'contain'}
            srcSet={srcSetFor(product.thumbnail)}
            sizes={
              compact
                ? '(min-width: 1280px) 220px, (min-width: 1024px) 240px, (min-width: 640px) 160px, 45vw'
                : '(min-width: 1024px) 250px, (min-width: 640px) 30vw, 45vw'
            }
            imgClassName={fullBleedPhoto ? undefined : compact ? 'p-1' : 'p-1.5'}
          />
        </Link>

        {product.badge && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-[3]">
            <Badge badge={product.badge} size={compact ? 'xs' : 'sm'} />
          </div>
        )}

        {product.stock <= 0 && (
          <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center bg-noir/55 backdrop-blur-[1px]">
            <span className="rounded-full border border-gold/50 bg-noir/40 px-3 py-1 text-[10px] tracking-widest text-gold uppercase">
              Indisponível
            </span>
          </div>
        )}

        <div className="absolute top-2.5 right-2.5 z-[3] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onFavorite}
            aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            aria-pressed={isFavorite}
            className={cn(
              'flex items-center justify-center rounded-full bg-white/85 text-noir shadow-sm backdrop-blur transition-all duration-300 hover:scale-110 active:scale-95 dark:bg-noir-3/85 dark:text-ivory',
              compact ? 'h-7 w-7' : 'h-8 w-8',
            )}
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
            className={cn(
              'flex items-center justify-center rounded-full bg-white/85 text-noir shadow-sm backdrop-blur transition-all duration-300 hover:scale-110 active:scale-95 dark:bg-noir-3/85 dark:text-ivory',
              compact ? 'h-7 w-7' : 'h-8 w-8',
            )}
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <div
          className={cn(
            'absolute inset-x-2.5 bottom-2.5 z-[3] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
            'translate-y-0 opacity-100 md:translate-y-12 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100',
          )}
        >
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

      <div className={cn('flex flex-1 flex-col', compact ? 'p-2.5' : 'p-3')}>
        <p
          className={cn(
            'line-clamp-1 text-[9px] font-medium tracking-[0.18em] text-stone-mid uppercase dark:text-stone-soft',
            compact && 'text-[8px]',
          )}
        >
          {product.subcategory}
        </p>

        <Link
          to={`/produto/${product.slug}`}
          className={cn(
            'mt-1 line-clamp-2 min-h-[2.5rem] font-display text-sm leading-snug font-medium text-noir transition-colors hover:text-gold dark:text-ivory',
            compact && 'min-h-[2.35rem] text-[13px]',
          )}
        >
          {product.name}
        </Link>

        <p
          className={cn(
            'mt-1 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-stone-mid dark:text-stone-soft',
            compact && 'min-h-[2.25rem] text-[11px]',
          )}
        >
          {product.shortDescription}
        </p>

        <div className="mt-1.5 flex min-h-[1.1rem] items-center gap-1.5">
          {(count > 0 || product.bestSeller) && (
            <>
              <Star
                className={cn('h-3 w-3 fill-gold text-gold', compact && 'h-2.5 w-2.5')}
                strokeWidth={1.75}
              />
              <span className={cn('text-[10px] text-stone-mid', compact && 'text-[9px]')}>
                {count > 0 ? `${avg.toFixed(1)} (${count})` : 'Mais vendido'}
              </span>
            </>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-2">
          <span className={cn('text-sm font-semibold text-gold', compact && 'text-[13px]')}>
            {formatPrice(product.price)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span
              className={cn(
                'text-[10px] text-stone-mid line-through dark:text-stone-soft',
                compact && 'text-[9px]',
              )}
            >
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
          {discount && (
            <span
              className={cn(
                'flex h-5 items-center justify-center rounded-full bg-red-500/10 px-1.5 text-[9px] font-bold text-red-600 dark:text-red-400',
                compact && 'h-4 px-1 text-[8px]',
              )}
            >
              -{discount}%
            </span>
          )}
        </div>
      </div>
    </motion.article>
  )
}
