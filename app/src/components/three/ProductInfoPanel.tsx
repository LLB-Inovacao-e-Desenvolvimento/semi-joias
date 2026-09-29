import { useEffect, useState } from 'react'
import { motion, useTransform, type Variants } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { X } from 'lucide-react'
import type { Product } from '@/types'
import { formatPrice } from '@/utils/format'
import { isPlaceholderValue } from '@/utils/placeholder'

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const update = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return isMobile
}

const STAGGER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } },
}

const ITEM: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
}

interface ProductInfoPanelProps {
  product: Product
  px: MotionValue<number>
  onClose: () => void
  hideFullLink?: boolean
}

export function ProductInfoPanel({ product, px, onClose, hideFullLink = false }: ProductInfoPanelProps) {
  const isMobile = useIsMobile()
  const slideX = useTransform(px, (v) => `${(1 - v) * 112}%`)
  const slideY = useTransform(px, (v) => `${(1 - v) * 118}%`)
  const opacity = useTransform(px, [0, 0.28, 1], [0, 0, 1])
  const pointer = useTransform(px, (v) => (v > 0.06 ? 'auto' : 'none'))

  const details = product.details ?? {}

  const attrs = [
    { label: 'Material', value: details.material },
    { label: 'Família olfativa', value: details.olfactoryFamily },
    { label: 'Volume', value: details.volume },
    { label: 'Concentração', value: details.concentration },
    { label: 'Pedras', value: details.stones?.join(', ') },
  ].filter((a) => a.value && !isPlaceholderValue(a.value))

  const noteGroups = [
    { label: 'Saída', items: details.topNotes ?? [] },
    { label: 'Coração', items: details.heartNotes ?? [] },
    { label: 'Fundo', items: details.baseNotes ?? [] },
  ].filter((g) => g.items.length > 0)

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-end lg:items-center lg:justify-end">
      <motion.div
        style={{ x: isMobile ? 0 : slideX, y: isMobile ? slideY : 0, opacity, pointerEvents: pointer }}
        className="pointer-events-auto w-full max-w-md p-4 lg:max-w-lg lg:p-8"
      >
        <div className="rounded-3xl border hairline bg-white/90 p-6 shadow-xl backdrop-blur-xl dark:bg-noir-2/90 lg:p-8">
          <motion.div variants={STAGGER} initial="hidden" animate="show">
            <motion.div variants={ITEM} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-gold">
                  {product.category} · {product.subcategory}
                </p>
                <h3 className="mt-2 font-display text-2xl font-medium tracking-tight text-noir dark:text-ivory">
                  {product.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar detalhes"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border hairline text-stone-mid transition-colors hover:text-gold dark:text-stone-soft"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </motion.div>

            <motion.div variants={ITEM} className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-gold">{formatPrice(product.price)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-sm text-stone-mid line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
              )}
            </motion.div>

            <motion.p
              variants={ITEM}
              className="mt-3 text-sm leading-relaxed text-stone-mid dark:text-stone-soft"
            >
              {product.shortDescription}
            </motion.p>

            {attrs.length > 0 && (
              <motion.dl variants={ITEM} className="mt-4 space-y-1.5">
                {attrs.map((a) => (
                  <div key={a.label} className="flex justify-between gap-3 text-sm">
                    <dt className="text-stone-mid dark:text-stone-soft">{a.label}</dt>
                    <dd className="font-medium text-noir dark:text-ivory">{a.value}</dd>
                  </div>
                ))}
              </motion.dl>
            )}

            {noteGroups.map((g) => (
              <motion.div key={g.label} variants={ITEM} className="mt-3">
                <p className="text-xs text-stone-mid dark:text-stone-soft">{g.label}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {g.items.map((n) => (
                    <span
                      key={n}
                      className="rounded-full border hairline px-3 py-1 text-xs text-noir dark:text-ivory"
                    >
                      {n}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}

            {!hideFullLink && (
              <motion.div variants={ITEM}>
                <a href="#especificacoes" className="btn-gold mt-6 w-full justify-center">
                  Ver detalhes completos
                </a>
              </motion.div>
            )}
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}