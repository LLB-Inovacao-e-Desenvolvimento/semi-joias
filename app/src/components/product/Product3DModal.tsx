import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useProduct3DStore } from '@/stores/product3d'
import { Product3DSection } from '../three/Product3DSection'

export function Product3DModal() {
  const { product, close } = useProduct3DStore()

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

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-noir/85 p-4 backdrop-blur-md"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label={`Vista 3D de ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="relative h-[min(680px,90vh)] w-full max-w-5xl overflow-hidden rounded-3xl border hairline bg-gradient-to-b from-ivory-2 to-ivory shadow-2xl dark:from-noir-2 dark:to-noir"
            onClick={(e) => e.stopPropagation()}
          >
            <Product3DSection product={product} autoStart hideHints hideFullLink />

            <button
              type="button"
              onClick={close}
              aria-label="Fechar visualização 3D"
              className="absolute top-4 left-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border hairline bg-white/85 text-noir backdrop-blur transition-colors hover:bg-gold hover:text-noir dark:bg-noir-3/85 dark:text-ivory"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-4 md:px-20">
              <span className="rounded-full border hairline bg-white/85 px-4 py-2 text-xs font-medium text-noir backdrop-blur dark:bg-noir-3/85 dark:text-ivory">
                3D interativo — a peça gira sozinha; arraste para alternar entre visão e detalhes
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}