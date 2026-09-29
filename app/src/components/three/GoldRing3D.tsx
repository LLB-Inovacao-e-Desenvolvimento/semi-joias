import { Suspense, lazy } from 'react'
import { useReducedMotion } from 'motion/react'

const HeroScene = lazy(() => import('./HeroScene'))

export function GoldRing3D({ className }: { className?: string }) {
  const reduce = useReducedMotion()

  if (reduce) return null

  return (
    <div className={className} aria-hidden="true">
      <Suspense fallback={null}>
        <HeroScene />
      </Suspense>
    </div>
  )
}