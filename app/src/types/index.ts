export type Category =
  | 'joias'
  | 'semi-joias'
  | 'perfumes'

export type Subcategory =
  | 'aneis'
  | 'aliancas'
  | 'brincos'
  | 'colares'
  | 'pulseiras'
  | 'pingentes'
  | 'conjuntos'
  | 'femininos'
  | 'masculinos'
  | 'unissex'
  | 'kits'
  | 'importados'
  | 'nacionais'

export type Badge = 'NOVO' | 'MAIS VENDIDO' | 'EXCLUSIVO' | 'OFERTA' | 'ULTIMAS UNIDADES'

export interface PerfumeDetails {
  brand?: string
  volume?: string
  type?: string
  olfactoryFamily?: string
  topNotes?: string[]
  heartNotes?: string[]
  baseNotes?: string[]
  concentration?: string
  gender?: 'Feminino' | 'Masculino' | 'Unissex'
}

export interface JewelryDetails {
  material?: string
  goldKarat?: string
  plating?: string
  stones?: string[]
  weight?: string
  dimensions?: string
  certification?: string
  warranty?: string
  care?: string
  color?: string
  size?: string
}

export interface Product {
  id: string
  name: string
  slug: string
  category: Category
  subcategory: Subcategory
  brand?: string
  description: string
  shortDescription: string
  richDescription: string
  benefits: string[]
  price: number
  compareAtPrice?: number
  discount?: number
  images: string[]
  thumbnail: string
  stock: number
  sku: string
  color?: string
  size?: string
  weight?: string
  tags: string[]
  featured: boolean
  new: boolean
  bestSeller: boolean
  promotion: boolean
  badge?: Badge
  kit?: KitInfo
  details?: JewelryDetails & PerfumeDetails
  active?: boolean
  isCustom?: boolean
  createdAt: string
  updatedAt: string
}

export interface KitInfo {
  includes: string[]
  individualPrice: number
  savings: number
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface CategoryInfo {
  id: Category
  name: string
  description: string
  image: string
  productCount?: number
}

export interface SubcategoryInfo {
  id: Subcategory
  name: string
  category: Category
}

export interface StoreConfig {
  name: string
  slogan: string
  description: string
  logo?: string
  whatsapp: string
  instagram: string
  facebook: string
  tiktok: string
  email: string
  address: string
  hours: string
  currency: string
  installments: number
  promoBanner?: string
  lowStockThreshold?: number
  qrCodeUrl?: string
}