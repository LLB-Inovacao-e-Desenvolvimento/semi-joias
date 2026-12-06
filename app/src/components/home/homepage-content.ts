/**
 * Conteudo da homepage publica, resolvido a partir da configuracao salva.
 *
 * Este modulo e PURO (sem React, sem store): ele decide o que o visitante ve
 * a partir do `homepage.hero` / `homepage.banners` persistidos no banco.
 * Mantem a regra testavel e deixa o componente `Hero`/`BannersSection`
 * responsavel apenas por desenhar.
 */

export interface HeroCta {
  /** Texto do botao. */
  text: string
  /** Link ja validado (interno ou externo). */
  link: string
  /** `true` quando o link deve abrir em nova aba (`<a href>`). */
  external: boolean
}

export interface HeroContent {
  /** Titulo configurado (ou o padrao da loja). */
  title: string
  /** Titulo quebrado em linhas; a ultima recebe o destaque em gradiente. */
  titleLines: string[]
  /** `false` quando o titulo e o placeholder/valor padrao da loja. */
  hasCustomTitle: boolean
  subtitle: string
  primary: HeroCta
  secondary: HeroCta
  /** Imagem configurada ou a imagem padrao. */
  image: string
}

export interface BannerItem {
  id: string
  image: string
  link: string
  alt: string
  enabled: boolean
  order: number
}

/** Placeholder historico do editor: nunca deve vazar para o site. */
export const HERO_TITLE_PLACEHOLDER = '[NOME DA LOJA]'
/** Titulo padrao da loja (mantem o layout original de duas linhas). */
export const DEFAULT_HERO_TITLE = 'Elegância que acompanha você.'
/** Subtitulo padrao da loja. */
export const DEFAULT_HERO_SUBTITLE =
  'Joias, semi joias e perfumes selecionados para quem valoriza sofisticação em cada detalhe.'

const DEFAULT_PRIMARY_CTA = { text: 'Explorar coleção', link: '/catalogo' }
const DEFAULT_SECONDARY_CTA = { text: 'Ver novidades', link: '/novidades' }

/**
 * Valida o link salvo pelo admin.
 *
 * Aceita caminho interno (`/catalogo`), `http(s)`, `mailto:` e `tel:`.
 * Qualquer outro esquema (`javascript:`, `data:`, ...) cai no fallback seguro.
 */
export function resolveCtaLink(rawLink: string | undefined | null, fallback: string): string {
  const value = (rawLink ?? '').trim()
  if (!value) return fallback
  if (value.startsWith('/')) return value
  if (/^https?:\/\//i.test(value)) return value
  if (/^(mailto:|tel:)/i.test(value)) return value
  return fallback
}

/** `true` para links que nao pertencem a aplicacao (abrem em nova aba). */
export function isExternalLink(link: string): boolean {
  return /^(https?:\/\/|mailto:|tel:)/i.test(link)
}

/** Resolve o CTA (texto + link + destino) a partir da configuracao. */
export function resolveCta(
  cta: { text?: string; link?: string } | undefined,
  fallback: { text: string; link: string },
): HeroCta {
  const link = resolveCtaLink(cta?.link, fallback.link)
  return {
    text: (cta?.text ?? '').trim() || fallback.text,
    link,
    external: isExternalLink(link),
  }
}

/**
 * Conteudo exibido pelo Hero.
 *
 * `hero` e o objeto salvo pelo admin; `fallbackImage` e a imagem usada quando
 * o admin nao enviou nenhuma.
 */
export function resolveHeroContent(
  hero: {
    title?: string
    subtitle?: string
    ctaPrimary?: { text?: string; link?: string }
    ctaSecondary?: { text?: string; link?: string }
    image?: string
  } | undefined,
  fallbackImage: string,
): HeroContent {
  const rawTitle = (hero?.title ?? '').trim()
  const hasCustomTitle =
    rawTitle.length > 0 &&
    rawTitle !== HERO_TITLE_PLACEHOLDER &&
    rawTitle !== DEFAULT_HERO_TITLE

  const rawSubtitle = (hero?.subtitle ?? '').trim()
  // O subtitulo padrao historico era igual ao titulo; nesse caso mantemos o
  // texto institucional da loja em vez de repetir o titulo.
  const subtitle =
    rawSubtitle && rawSubtitle !== DEFAULT_HERO_TITLE ? rawSubtitle : DEFAULT_HERO_SUBTITLE

  return {
    title: hasCustomTitle ? rawTitle : DEFAULT_HERO_TITLE,
    titleLines: hasCustomTitle ? rawTitle.split('\n') : [],
    hasCustomTitle,
    subtitle,
    primary: resolveCta(hero?.ctaPrimary, DEFAULT_PRIMARY_CTA),
    secondary: resolveCta(hero?.ctaSecondary, DEFAULT_SECONDARY_CTA),
    image: (hero?.image ?? '').trim() || fallbackImage,
  }
}

/**
 * Banners que o storefront deve exibir: ativos, com imagem, na ordem
 * configurada. Banner sem imagem nao renderizaria nada util.
 */
export function selectActiveBanners(banners: BannerItem[] | undefined): BannerItem[] {
  if (!Array.isArray(banners)) return []
  return banners
    .filter((banner) => banner && banner.enabled && banner.image)
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}
