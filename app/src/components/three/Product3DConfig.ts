export type Phase = 'initial' | 'hero' | 'details'

export interface Driver {
  py: number
  px: number
}

export const PRODUCT_3D_CONFIG = {
  initialY: -0.72,
  heroY: 0.3,
  heroX: 0.45,
  detailsX: 0.9,
  initialRotation: 0.22,
  rotationTotal: 2.4,
  tiltTotal: 0.14,
  idleSpeed: 0.55,
  scaleAtDetails: 0.82,
  introScale: 0.55,
  floatAmplitude: 0.06,
  floorY: -1.4,
  dragReferenceY: 140,
  dragReferenceX: 150,
  snapThreshold: 0.45,
  spring: { type: 'spring', stiffness: 210, damping: 26 } as const,
} as const

export const isCoarsePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export const dragRefY = () =>
  PRODUCT_3D_CONFIG.dragReferenceY * (isCoarsePointer() ? 0.7 : 1)

export const dragRefX = () =>
  PRODUCT_3D_CONFIG.dragReferenceX * (isCoarsePointer() ? 0.7 : 1)

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v))

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)