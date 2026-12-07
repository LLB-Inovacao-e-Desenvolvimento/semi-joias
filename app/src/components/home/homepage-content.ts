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

/* ────────────────────────────────────────────────────────────────────────────
 * Redes sociais e newsletter
 *
 * O editor de configuracoes da loja salva `instagram`, `facebook`, `tiktok`,
 * `whatsapp` e `email` como texto livre. Enquanto a loja nao preencheu esses
 * campos, os valores sao PLACEHOLDERS entre colchetes (ex.: `[FACEBOOK DA
 * LOJA]`). Um placeholder nao pode virar link clicavel na vitrine: seria um
 * link para "facebook.com/[FACEBOOK DA LOJA]".
 * ──────────────────────────────────────────────────────────────────────────── */

export type SocialNetwork = 'instagram' | 'facebook' | 'tiktok' | 'whatsapp'

export interface SocialLink {
  network: SocialNetwork
  label: string
  href: string
}

export interface NewsletterTarget {
  /** `none` quando a loja nao tem WhatsApp nem e-mail valido. */
  kind: 'whatsapp' | 'email' | 'none'
  /** Link base (sem mensagem). */
  href: string
  /** Rotulo do botao. */
  label: string
  /** Numero (whatsapp) ou endereco (email), para montar a mensagem. */
  contact: string
}

const SOCIAL_NETWORKS: Array<{ network: SocialNetwork; label: string }> = [
  { network: 'instagram', label: 'Instagram' },
  { network: 'facebook', label: 'Facebook' },
  { network: 'tiktok', label: 'TikTok' },
]

/**
 * `true` para valores vazios ou placeholders entre colchetes.
 *
 * O editor usa a convencao `[CAMPO DA LOJA]`; esses textos sao material de
 * preenchimento, nunca configuracao real.
 */
export function isPlaceholderValue(value: string | undefined | null): boolean {
  const trimmed = (value ?? '').trim()
  if (!trimmed) return true
  return trimmed.startsWith('[') && trimmed.endsWith(']')
}

function buildSocialHref(network: SocialNetwork, raw: string): string {
  if (/^https?:\/\//i.test(raw)) return raw

  let handle = raw.replace(/^@+/, '').trim()
  handle = handle.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '')

  if (network === 'instagram') {
    handle = handle.replace(/^instagram\.com\//i, '')
  } else if (network === 'facebook') {
    handle = handle.replace(/^(facebook|fb)\.com\//i, '')
  } else if (network === 'tiktok') {
    handle = handle.replace(/^tiktok\.com\//i, '').replace(/^@+/, '')
  }

  if (!handle) return ''
  if (network === 'instagram') return `https://instagram.com/${handle}`
  if (network === 'facebook') return `https://facebook.com/${handle}`
  if (network === 'tiktok') return `https://tiktok.com/@${handle}`
  return ''
}

/**
 * Redes sociais utilizaveis, a partir da configuracao da loja.
 *
 * Placeholders e campos vazios sao ignorados; o WhatsApp so entra quando o
 * numero tem digitos suficientes para abrir conversa.
 */
export function resolveSocialLinks(
  config:
    | {
        instagram?: string
        facebook?: string
        tiktok?: string
        whatsapp?: string
      }
    | undefined
    | null,
): SocialLink[] {
  const links: SocialLink[] = []

  for (const { network, label } of SOCIAL_NETWORKS) {
    const raw = (config?.[network] ?? '').trim()
    if (isPlaceholderValue(raw)) continue
    const href = buildSocialHref(network, raw)
    if (!href) continue
    links.push({ network, label, href })
  }

  const whatsapp = (config?.whatsapp ?? '').replace(/\D/g, '')
  if (whatsapp.length >= 10) {
    links.push({ network: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/${whatsapp}` })
  }

  return links
}

/**
 * Canal de contato da secao de newsletter.
 *
 * Nao existe tabela de assinantes no schema (e nenhuma migration e criada
 * aqui): a secao NAO inventa persistencia. O "assinante" fala com a loja pelo
 * canal que ela ja usa — WhatsApp, ou e-mail quando nao ha WhatsApp.
 */
export function resolveNewsletterTarget(
  config: { whatsapp?: string; email?: string } | undefined | null,
): NewsletterTarget {
  const whatsapp = (config?.whatsapp ?? '').replace(/\D/g, '')
  if (whatsapp.length >= 10) {
    return {
      kind: 'whatsapp',
      href: `https://wa.me/${whatsapp}`,
      label: 'Assinar pelo WhatsApp',
      contact: whatsapp,
    }
  }

  const email = (config?.email ?? '').trim()
  if (!isPlaceholderValue(email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      kind: 'email',
      href: `mailto:${email}`,
      label: 'Assinar por e-mail',
      contact: email,
    }
  }

  return { kind: 'none', href: '', label: 'Falar com a loja', contact: '' }
}
