export type PhotoId = string

export const unsplash = (id: PhotoId, w: number, q = 62): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=entropy&w=${w}&q=${q}`

export const imgSrcSet = (id: PhotoId, widths: number[] = [400, 800]): string =>
  widths.map((w) => `${unsplash(id, w)} ${w}w`).join(', ')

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
  const ids = PRODUCT_PHOTOS[slug] ?? PRODUCT_PHOTOS['anel-solitario-ouro-18k']
  return ids.map((id) => unsplash(id, w))
}

export const productThumb = (slug: string): string => unsplash(PRODUCT_PHOTOS[slug]?.[0] ?? 'photo-1605100804763-247f67b3557e', 400)

export const productThumbSrcSet = (slug: string): string =>
  imgSrcSet(PRODUCT_PHOTOS[slug]?.[0] ?? 'photo-1605100804763-247f67b3557e')

export const ABOUT_IMG = unsplash('photo-1611652022419-a9419f74343d', 900, 65)
