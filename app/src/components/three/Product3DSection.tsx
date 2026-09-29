import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { ArrowLeft, ArrowUp, RotateCcw } from 'lucide-react'
import type { Product } from '@/types'
import {
  PRODUCT_3D_CONFIG as CFG,
  clamp,
  dragRefX,
  dragRefY,
  type Driver,
  type Phase,
} from './Product3DConfig'
import { Product3DInteraction } from './Product3DInteraction'
import { ProductInfoPanel } from './ProductInfoPanel'
import { ProductFallback } from './ProductFallback'

const ProductScene = lazy(() => import('./ProductScene'))

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

export function Product3DSection({
  product,
  autoStart = false,
  hideHints = false,
  hideFullLink = false,
}: {
  product: Product
  autoStart?: boolean
  hideHints?: boolean
  hideFullLink?: boolean
}) {
  const reduce = useReducedMotion()
  const [webglOk] = useState(detectWebGL)
  const [phase, setPhase] = useState<Phase>('initial')

  const y = useMotionValue(0)
  const x = useMotionValue(0)
  const py = useTransform(y, (v) => clamp(-v / dragRefY(), 0, 1))
  const px = useTransform(x, (v) => clamp(-v / dragRefX(), 0, 1))
  const driver = useRef<Driver>({ py: 0, px: 0 })

  useMotionValueEvent(py, 'change', (v) => {
    driver.current.py = v
  })
  useMotionValueEvent(px, 'change', (v) => {
    driver.current.px = v
  })

  const handleDrag = useCallback(
    (offsetX: number, offsetY: number) => {
      if (phase === 'initial') y.set(offsetY)
      else x.set(offsetX)
    },
    [phase, x, y],
  )

  const onDragEnd = useCallback(() => {
    if (phase === 'initial') {
      if (py.get() >= CFG.snapThreshold) {
        animate(y, -dragRefY(), { ...CFG.spring, onComplete: () => setPhase('hero') })
      } else {
        animate(y, 0, CFG.spring)
      }
      return
    }
    if (px.get() >= CFG.snapThreshold) {
      animate(x, -dragRefX(), { ...CFG.spring, onComplete: () => setPhase('details') })
    } else {
      animate(x, 0, { ...CFG.spring, onComplete: () => setPhase('hero') })
    }
  }, [phase, py, px, x, y])

  const goDetails = useCallback(() => {
    const finish = () =>
      animate(x, -dragRefX(), { ...CFG.spring, onComplete: () => setPhase('details') })
    if (phase === 'initial') {
      animate(y, -dragRefY(), { ...CFG.spring, onComplete: finish })
    } else {
      finish()
    }
  }, [phase, x, y])

  const backToHero = useCallback(() => {
    animate(x, 0, { ...CFG.spring, onComplete: () => setPhase('hero') })
  }, [x])

  const reset = useCallback(() => {
    setPhase('initial')
    animate(x, 0, CFG.spring)
    animate(y, 0, CFG.spring)
  }, [x, y])

  useEffect(() => {
    if (!autoStart) return
    const t = setTimeout(() => {
      animate(y, -dragRefY(), {
        ...CFG.spring,
        onComplete: () => {
          setPhase('hero')
          animate(x, -dragRefX(), {
            ...CFG.spring,
            onComplete: () => setPhase('details'),
          })
        },
      })
    }, 350)
    return () => clearTimeout(t)
  }, [autoStart, x, y])

  const hintUp = useMotionValue(1)
  const hintLeft = useMotionValue(0)

  useMotionValueEvent(py, 'change', (v) => {
    hintUp.set(phase === 'initial' && v < 0.05 ? 1 : 0)
  })

  useEffect(() => {
    hintLeft.set(phase === 'hero' ? 1 : 0)
  }, [phase, hintLeft])

  if (reduce || !webglOk) return <ProductFallback product={product} />

  return (
    <div className="absolute inset-0" role="img" aria-label={`Vista 3D interativa de ${product.name}`}>
      <Product3DInteraction phase={phase} onDrag={handleDrag} onDragEnd={onDragEnd}>
        <Suspense fallback={null}>
          <ProductScene product={product} driver={driver} />
        </Suspense>
      </Product3DInteraction>

      {!hideHints && (
        <motion.div
          style={{ opacity: hintUp }}
          className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-4"
        >
          <span className="flex items-center gap-2 rounded-full border hairline bg-white/85 px-4 py-2 text-xs font-medium text-noir backdrop-blur dark:bg-noir-3/85 dark:text-ivory">
            <ArrowUp className="h-3.5 w-3.5 text-gold" strokeWidth={2} />
            Arraste para cima para apresentar
          </span>
        </motion.div>
      )}

      {!hideHints && (
        <motion.div
          style={{ opacity: hintLeft }}
          className="pointer-events-none absolute top-6 left-1/2 z-10 flex -translate-x-1/2 justify-center px-4"
        >
          <span className="flex items-center gap-2 rounded-full border hairline bg-white/85 px-4 py-2 text-xs font-medium text-noir backdrop-blur dark:bg-noir-3/85 dark:text-ivory">
            <ArrowLeft className="h-3.5 w-3.5 text-gold" strokeWidth={2} />
            Arraste para a esquerda para ver detalhes
          </span>
        </motion.div>
      )}

      <div className="absolute top-4 right-4 z-20 flex gap-2">
        <button
          type="button"
          onClick={goDetails}
          className="rounded-full border hairline bg-white/85 px-4 py-2 text-xs font-medium text-noir backdrop-blur transition-colors hover:border-gold hover:text-gold dark:bg-noir-3/85 dark:text-ivory"
        >
          Detalhes
        </button>
        {(phase === 'hero' || phase === 'details') && (
          <button
            type="button"
            onClick={reset}
            aria-label="Reiniciar apresentação"
            className="flex h-8 w-8 items-center justify-center rounded-full border hairline bg-white/85 text-noir backdrop-blur transition-colors hover:border-gold hover:text-gold dark:bg-noir-3/85 dark:text-ivory"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        )}
      </div>

      <ProductInfoPanel product={product} px={px} onClose={backToHero} hideFullLink={hideFullLink} />
    </div>
  )
}