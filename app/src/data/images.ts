export type PhotoId = string

export const unsplash = (id: PhotoId, w: number, q = 62): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=entropy&w=${w}&q=${q}`

export const imgSrcSet = (id: PhotoId, widths: number[] = [400, 800]): string =>
  widths.map((w) => `${unsplash(id, w)} ${w}w`).join(', ')

// Only URLs literally produced by `unsplash()` can be safely widened into a srcSet.
// Anything else (data URL, other host, relative path) returns undefined so the caller
// keeps the stored `src` untouched and never gets a srcSet pointing at another image.
// The stored width is always kept as a candidate, so the browser can never discard `src`.
const UNSPLASH_URL_PATTERN =
  /^https:\/\/images\.unsplash\.com\/(photo-[a-z0-9-]+)\?auto=format&fit=crop&crop=entropy&w=(\d+)&q=(\d+)$/

export const srcSetFor = (src: string | undefined | null, widths: number[] = [400, 800]): string | undefined => {
  const match = src ? UNSPLASH_URL_PATTERN.exec(src) : null
  if (!match) return undefined
  // Defaults so `noUncheckedIndexedAccess` (programa do servidor) aceita:
  // o regex so casa com os 3 grupos preenchidos, os defaults nunca disparam.
  const [, id = '', srcWidth = '0', quality = '62'] = match
  if (!id) return undefined
  const candidates = new Set([...widths, Number(srcWidth)])
  return [...candidates]
    .sort((a, b) => a - b)
    .map((w) => `${unsplash(id, w, Number(quality))} ${w}w`)
    .join(', ')
}

export const heroSrcSet = imgSrcSet('photo-1617038220319-276d3cfab638', [800, 1200, 1600])
export const heroImg = unsplash('photo-1617038220319-276d3cfab638', 1600, 70)

export const CATEGORY_IMAGES: Record<string, PhotoId> = {
  joias: 'photo-1605100804763-247f67b3557e',
  'semi-joias': 'photo-1599643478518-a784e5dc4c8f',
  perfumes: 'photo-1541643600914-78b084683601',
}

export const PRODUCT_PHOTOS: Record<string, PhotoId[]> = {
  'anel-solitario-ouro-18k': [
    'photo-1605100804763-247f67b3557e',
    'photo-1573408301185-9146fe634ad0',
    'photo-1515562141207-7a88fb7ce338',
  ],
  'aliancas-casamento-ouro-18k': [
    'photo-1573408301185-9146fe634ad0',
    'photo-1605100804763-247f67b3557e',
  ],
  'colar-coracao-zirconias': [
    'photo-1599643478518-a784e5dc4c8f',
    'photo-1611652022419-a9419f74343d',
  ],
  'brincos-argola-banho-ouro': [
    'photo-1535632066927-ab7c9ab60908',
    'photo-1599643478518-a784e5dc4c8f',
  ],
  'pulseira-tennis-banho-ouro': [
    'photo-1611591437281-460bfbe1220a',
    'photo-1611652022419-a9419f74343d',
  ],
  'perfume-feminino-floral-100ml': [
    'photo-1541643600914-78b084683601',
    'photo-1523293182086-7651a899d37f',
  ],
  'perfume-masculino-amadeirado-100ml': [
    'photo-1587017539504-67cfbddac569',
    'photo-1592945403244-b3fbafd7f539',
  ],
  'perfume-unissex-citrico-75ml': [
    'photo-1594035910387-fea47794261f',
    'photo-1557170334-a9632e77c6e4',
  ],
  'kit-presente-colar-brinco': [
    'photo-1617038220319-276d3cfab638',
    'photo-1599643478518-a784e5dc4c8f',
  ],
  'kit-perfume-hidratante': [
    'photo-1557170334-a9632e77c6e4',
    'photo-1541643600914-78b084683601',
  ],
  'pingente-lua-banho-ouro': [
    'photo-1602173574767-37ac01994b2a',
    'photo-1599643478518-a784e5dc4c8f',
  ],
  'colar-gargantilha-banho-ouro': [
    'photo-1611652022419-a9419f74343d',
    'photo-1599643478518-a784e5dc4c8f',
  ],
  'anel-solitario-prata-925': [
    'photo-1515562141207-7a88fb7ce338',
    'photo-1605100804763-247f67b3557e',
  ],
  'perfume-importado-noturno-50ml': [
    'photo-1592945403244-b3fbafd7f539',
    'photo-1587017539504-67cfbddac569',
  ],
  'kit-presente-masculino': [
    'photo-1523293182086-7651a899d37f',
    'photo-1587017539504-67cfbddac569',
  ],
  'pulseira-ouro-18k-fina': [
    'photo-1611591437281-460bfbe1220a',
    'photo-1611652022419-a9419f74343d',
  ],
  'brincos-ouro-18k-classicos': [
    'photo-1535632066927-ab7c9ab60908',
    'photo-1599643478518-a784e5dc4c8f',
  ],
  'perfume-nacional-citrico-100ml': [
    'photo-1615634260167-c8cdede054de',
    'photo-1594035910387-fea47794261f',
  ],
}

export const productImages = (slug: string, w: number): string[] => {
  const ids = PRODUCT_PHOTOS[slug]
  if (!ids || ids.length === 0) return []
  return ids.map((id) => unsplash(id, w))
}

export const productThumb = (slug: string): string => {
  const id = PRODUCT_PHOTOS[slug]?.[0]
  return id ? unsplash(id, 400) : ''
}

export const ABOUT_IMG = unsplash('photo-1611652022419-a9419f74343d', 900, 65)
