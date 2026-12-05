import type { CSSProperties } from 'react'
import type { ImageFocus } from '@/types'

/**
 * Enquadramento da imagem principal do produto.
 *
 * `x`/`y` variam de -1 a 1 e representam o deslocamento normalizado dentro do
 * espaco que sobra quando a imagem e ampliada. `zoom` comeca em 1 (imagem
 * inteira) e vai ate 2.5. O valor e persistido junto ao produto (dentro do
 * JSON `details`, sem alterar o schema do banco) e lido tanto no painel quanto
 * na vitrine. Produtos antigos, sem esse campo, caem no padrao centralizado.
 *
 * O tipo em si mora em `@/types`; reexportamos aqui para que os consumidores
 * do helper importem contrato e normalizacao do mesmo modulo.
 */
export type { ImageFocus }

export const DEFAULT_IMAGE_FOCUS: ImageFocus = { x: 0, y: 0, zoom: 1 }

export const IMAGE_FOCUS_MIN_ZOOM = 1
export const IMAGE_FOCUS_MAX_ZOOM = 2.5

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.min(max, Math.max(min, numeric))
}

/**
 * Normaliza qualquer valor vindo da API/localStorage para o contrato do
 * enquadramento. Nunca lanca: valor invalido vira o padrao.
 */
export function normalizeImageFocus(value: unknown): ImageFocus {
  if (!value || typeof value !== 'object') return DEFAULT_IMAGE_FOCUS
  const candidate = value as Partial<ImageFocus>
  return {
    x: clampNumber(candidate.x, -1, 1, 0),
    y: clampNumber(candidate.y, -1, 1, 0),
    zoom: clampNumber(candidate.zoom, IMAGE_FOCUS_MIN_ZOOM, IMAGE_FOCUS_MAX_ZOOM, 1),
  }
}

/** Le o enquadramento do produto, aceitando o campo promovido ou dentro de `details`. */
export function getProductImageFocus(product: {
  imageFocus?: unknown
  details?: unknown
} | null | undefined): ImageFocus {
  if (!product) return DEFAULT_IMAGE_FOCUS
  const details = product.details
  const nested =
    details && typeof details === 'object' && !Array.isArray(details)
      ? (details as { imageFocus?: unknown }).imageFocus
      : undefined
  return normalizeImageFocus(product.imageFocus ?? nested)
}

/**
 * Transform aplicado ao elemento que envolve a imagem.
 *
 * A translacao usa a sobra real criada pelo zoom ((zoom - 1) / 2 de cada
 * lado). Assim x = -1/1 encosta exatamente nas bordas sem abrir faixa vazia,
 * independentemente do tamanho do container.
 */
export function focusToTransform(focus: ImageFocus): string {
  const safe = normalizeImageFocus(focus)
  const shift = (safe.zoom - 1) * 50
  return `translate3d(${safe.x * shift}%, ${safe.y * shift}%, 0) scale(${safe.zoom})`
}

export function focusToStyle(focus: ImageFocus): CSSProperties {
  return {
    transform: focusToTransform(focus),
    transformOrigin: 'center center',
  }
}
