/**
 * Composicao da homepage publica a partir de `homepage.sections`.
 *
 * Este modulo e PURO (sem React, sem store): ele decide QUAIS blocos aparecem
 * e EM QUE ORDEM, a partir da lista que o admin salva no banco
 * (`store_config.data.homepage.sections`).
 *
 * Antes, a home era uma lista fixa no `HomePage.tsx` (Hero -> Banners ->
 * Categorias -> FeaturedProducts -> Benefits -> About). O editor da homepage
 * permitia desabilitar e reordenar secoes, mas nada disso mudava no site:
 * o `enabled` e o `order` eram gravados e nunca lidos. Este modulo e a
 * fronteira que faz a configuracao valer de fato.
 *
 * Regras que ficam explicitas aqui (e portanto testaveis):
 *
 * 1. `hero` e `banners` sao BLOCOS DE TOPO: ficam sempre no comeco, fora da
 *    lista do corpo. Se o admin criar uma secao desses tipos, ela passa a
 *    controlar a exibicao do bloco de topo; se nao criar, o bloco aparece
 *    (comportamento historico).
 * 2. `enabled: false` remove a secao do corpo.
 * 3. `order` define a ordem; empates mantem a ordem de origem (sort estavel).
 * 4. `type` desconhecido e ignorado — nunca quebra a home.
 * 5. Uma secao de produtos e parametrizada por `config.source` e `config.limit`.
 */

import type { Product } from '@/types'

export type HomepageSectionType =
  | 'hero'
  | 'banners'
  | 'categories'
  | 'products'
  | 'benefits'
  | 'social'
  | 'newsletter'
  | 'institutional'

/** Origem dos produtos exibidos por uma secao do tipo `products`. */
export type ProductsSource = 'featured' | 'bestseller' | 'new' | 'promotion'

export const PRODUCTS_SOURCES: readonly ProductsSource[] = [
  'featured',
  'bestseller',
  'new',
  'promotion',
]

export const DEFAULT_PRODUCTS_LIMIT = 8
export const MAX_PRODUCTS_LIMIT = 24

export interface HomepageSectionInput {
  id?: string
  type?: string
  title?: string
  enabled?: boolean
  order?: number
  config?: Record<string, unknown>
}

/** Secao normalizada, pronta para virar componente. */
export interface HomepageSectionPlan {
  id: string
  type: HomepageSectionType
  title: string
  order: number
  config: Record<string, unknown>
}

/**
 * Composicao final da home.
 *
 * `hero`/`banners` sao blocos de topo; `body` e a lista ordenada das demais
 * secoes.
 */
export interface HomepageLayout {
  hero: boolean
  banners: boolean
  body: HomepageSectionPlan[]
}

const KNOWN_SECTION_TYPES: readonly HomepageSectionType[] = [
  'hero',
  'banners',
  'categories',
  'products',
  'benefits',
  'social',
  'newsletter',
  'institutional',
]

export function isHomepageSectionType(value: unknown): value is HomepageSectionType {
  return typeof value === 'string' && (KNOWN_SECTION_TYPES as readonly string[]).includes(value)
}

function normalizeConfig(config: unknown): Record<string, unknown> {
  if (!config || typeof config !== 'object' || Array.isArray(config)) return {}
  return config as Record<string, unknown>
}

/**
 * Resolve a composicao da home a partir das secoes salvas.
 *
 * Entrada tolerante: qualquer payload invalido (ausente, nao-array, itens
 * quebrados) resulta em uma home valida — no pior caso, apenas os blocos de
 * topo. Uma configuracao corrompida no banco nao pode derrubar a vitrine.
 */
export function resolveHomepageLayout(sections: unknown): HomepageLayout {
  const layout: HomepageLayout = { hero: true, banners: true, body: [] }
  if (!Array.isArray(sections)) return layout

  const body: HomepageSectionPlan[] = []
  let heroSeen = false
  let bannersSeen = false

  sections.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return
    const section = raw as HomepageSectionInput
    if (!isHomepageSectionType(section.type)) return

    const enabled = section.enabled !== false

    if (section.type === 'hero') {
      heroSeen = true
      layout.hero = enabled
      return
    }
    if (section.type === 'banners') {
      bannersSeen = true
      layout.banners = enabled
      return
    }
    if (!enabled) return

    body.push({
      id:
        typeof section.id === 'string' && section.id.trim().length > 0
          ? section.id.trim()
          : `section-${index}`,
      type: section.type,
      title: typeof section.title === 'string' ? section.title.trim() : '',
      order:
        typeof section.order === 'number' && Number.isFinite(section.order)
          ? section.order
          : index,
      config: normalizeConfig(section.config),
    })
  })

  // Sem secao de topo cadastrada, os blocos de topo continuam valendo
  // (comportamento historico da home).
  if (!heroSeen) layout.hero = true
  if (!bannersSeen) layout.banners = true

  // `Array.prototype.sort` e estavel: empates de `order` mantem a ordem de
  // origem, que e a ordem em que o admin salvou a lista.
  layout.body = body.sort((a, b) => a.order - b.order)
  return layout
}

/** Normaliza `config.source`; valor ausente ou invalido cai em `featured`. */
export function resolveProductsSource(raw: unknown): ProductsSource {
  return typeof raw === 'string' && (PRODUCTS_SOURCES as readonly string[]).includes(raw)
    ? (raw as ProductsSource)
    : 'featured'
}

/** Normaliza `config.limit` (1..24). Valor ausente ou invalido cai em 8. */
export function resolveProductsLimit(raw: unknown): number {
  const parsed = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(parsed)) return DEFAULT_PRODUCTS_LIMIT
  return Math.min(MAX_PRODUCTS_LIMIT, Math.max(1, Math.floor(parsed)))
}

/** Le `config.source` e `config.limit` de uma secao do tipo `products`. */
export function resolveProductsSectionConfig(config: unknown): {
  source: ProductsSource
  limit: number
} {
  const normalized = normalizeConfig(config)
  return {
    source: resolveProductsSource(normalized.source),
    limit: resolveProductsLimit(normalized.limit),
  }
}

/* ────────────────────────────────────────────────────────────────────────────
 * Reordenacao das secoes (arraste no editor da homepage)
 *
 * Sao funcoes PURAS: recebem a lista de ids e devolvem a nova lista. O
 * componente so cuida da geometria do ponteiro e do desenho. Assim a regra
 * de "onde o item cai" fica testavel sem DOM.
 * ──────────────────────────────────────────────────────────────────────────── */

/**
 * Move a secao arrastada para a posicao `insertIndex` da lista.
 *
 * `insertIndex` e o indice na lista JA SEM a secao arrastada (0 = primeiro
 * lugar). O item e reinserido nessa posicao e o resto mantem a ordem.
 */
export function moveSectionToIndex(
  ids: string[],
  draggedId: string,
  insertIndex: number,
): string[] {
  const from = ids.indexOf(draggedId)
  if (from < 0) return [...ids]

  const rest = ids.filter((id) => id !== draggedId)
  const target = Math.max(0, Math.min(rest.length, insertIndex))
  return [...rest.slice(0, target), draggedId, ...rest.slice(target)]
}

/** Retangulo de uma linha da lista, usado no calculo do destino do arraste. */
export interface SectionRowRect {
  id: string
  top: number
  height: number
}

/**
 * Calcula em que posicao a secao arrastada deve cair.
 *
 * Regra: o destino e a primeira linha cujo MEIO ficou ACIMA do ponteiro —
 * ou seja, o item e inserido antes dela. Passou do meio da ultima linha, ele
 * vai para o fim.
 *
 * Quando a linha "alvo" e a propria secao arrastada, o destino e a posicao
 * atual dela (soltar no mesmo lugar nao muda nada).
 */
export function computeDropIndex(
  rows: SectionRowRect[],
  currentIds: string[],
  draggedId: string,
  pointerY: number,
): number {
  const rest = currentIds.filter((id) => id !== draggedId)
  const from = currentIds.indexOf(draggedId)

  for (const row of rows) {
    if (pointerY >= row.top + row.height / 2) continue
    if (row.id === draggedId) return Math.max(0, Math.min(rest.length, from))
    const index = rest.indexOf(row.id)
    if (index >= 0) return index
  }

  return rest.length
}

/**
 * Seleciona os produtos de uma secao, conforme a origem pedida.
 *
 * - `featured`   -> produtos marcados como destaque
 * - `bestseller` -> produtos marcados como mais vendidos
 * - `promotion`  -> produtos em promocao
 * - `new`        -> produtos marcados como novidades, do mais novo para o
 *                   mais antigo. Se NENHUM produto estiver marcado como
 *                   novidade, usa os mais recentes por `createdAt` — uma secao
 *                   de novidades vazia na vitrine nao faz sentido.
 *
 * Produtos inativos (`active === false`) nunca aparecem na home publica.
 */
export function selectProductsForSource(
  products: Product[] | undefined | null,
  source: ProductsSource,
  limit: number,
): Product[] {
  if (!Array.isArray(products)) return []
  const safeLimit = resolveProductsLimit(limit)
  const active = products.filter((p) => p && p.active !== false)

  switch (source) {
    case 'featured':
      return active.filter((p) => p.featured === true).slice(0, safeLimit)
    case 'bestseller':
      return active.filter((p) => p.bestSeller === true).slice(0, safeLimit)
    case 'promotion':
      return active.filter((p) => p.promotion === true).slice(0, safeLimit)
    case 'new': {
      const flagged = active.filter((p) => p.new === true)
      const pool = flagged.length > 0 ? flagged : active
      return pool
        .slice()
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
        .slice(0, safeLimit)
    }
    default:
      return []
  }
}
