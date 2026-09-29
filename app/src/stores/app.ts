// @ts-nocheck
// @ts-nocheck
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Product, Category, Subcategory, Badge, StoreConfig } from '@/types'
import { PRODUCTS as DEFAULT_PRODUCTS } from '@/data/products'
import { CATEGORIES as DEFAULT_CATEGORIES, SUBCATEGORIES as DEFAULT_SUBCATEGORIES } from '@/config/navigation'
import { STORE as DEFAULT_STORE } from '@/config/store'
import { broadcast, subscribe, type SyncMessageType } from '@/lib/sync'
import { hashPassword, verifyPassword } from '@/lib/crypto'

export interface CategoryConfig {
  id: Category
  name: string
  description: string
  image: string
  order: number
  featured: boolean
  active: boolean
  subcategories: SubcategoryConfig[]
}

export interface SubcategoryConfig {
  id: Subcategory
  name: string
  category: Category
  order: number
  active: boolean
}

export interface HomepageSection {
  id: string
  type: 'hero' | 'banners' | 'categories' | 'products' | 'testimonials' | 'benefits' | 'social' | 'newsletter' | 'institutional'
  title: string
  enabled: boolean
  order: number
  config: Record<string, unknown>
}

export interface HomepageConfig {
  hero: {
    title: string
    subtitle: string
    ctaPrimary: { text: string; link: string }
    ctaSecondary: { text: string; link: string }
    image: string
    enable3D: boolean
  }
  sections: HomepageSection[]
  banners: Array<{ id: string; image: string; link: string; alt: string; enabled: boolean; order: number }>
  featuredProductIds: string[]
}

export interface User {
  id: string
  name: string
  email: string
  passwordHash: string
  role: 'user' | 'admin'
  active: boolean
  createdAt: string
  lastLoginAt?: string
  addresses?: UserAddress[]
}

export interface UserAddress {
  id: string
  label: string
  street: string
  number: string
  complement?: string
  neighborhood: string
  city: string
  state: string
  zipCode: string
  isDefault: boolean
}

export interface MediaFile {
  id: string
  name: string
  mime: string
  size: number
  width: number
  height: number
  dataUrl: string
  alt: string
  tags: string[]
  usedBy: Array<{ type: 'product' | 'category' | 'homepage' | 'banner'; refId: string }>
  createdAt: string
}

export interface FinancialRecord {
  id: string
  type: 'income' | 'expense'
  description: string
  amount: number
  category: string
  date: string
  createdAt: string
}

export interface Promotion {
  id: string
  name: string
  type: 'coupon' | 'scheduled' | 'badge'
  code?: string
  discountType: 'percent' | 'fixed'
  discountValue: number
  minAmount?: number
  maxUses?: number
  usedCount: number
  productIds?: string[]
  categoryIds?: Category[]
  startDate: string
  endDate: string
  active: boolean
  createdAt: string
}

export interface StockMovement {
  id: string
  productId: string
  type: 'in' | 'out' | 'adjustment'
  quantity: number
  reason: string
  reference?: string
  createdAt: string
}

export interface AppState {
  products: Product[]
  categories: CategoryConfig[]
  homepage: HomepageConfig
  users: User[]
  media: MediaFile[]
  finance: FinancialRecord[]
  promotions: Promotion[]
  stockMovements: StockMovement[]
  storeConfig: StoreConfig & { lowStockThreshold?: number }
  auth: {
    user: User | null
    token: string | null
    isAdmin: boolean
  }
  lastSync: number
  ui: {
    sidebarOpen: boolean
    theme: 'dark' | 'light'
  }
  getTotalIncome: () => number
  getTotalExpenses: () => number
  getProfit: () => number
}

const DEFAULT_CATEGORIES_CONFIG: CategoryConfig[] = DEFAULT_CATEGORIES.map((c, i) => ({
  id: c.id,
  name: c.name,
  description: c.description,
  image: c.image,
  order: i,
  featured: true,
  active: true,
  subcategories: DEFAULT_SUBCATEGORIES
    .filter(s => s.category === c.id)
    .map((sc, si) => ({ id: sc.id, name: sc.name, category: sc.category, order: si, active: true }))
}))

const DEFAULT_HOMEPAGE: HomepageConfig = {
  hero: {
    title: '[NOME DA LOJA]',
    subtitle: 'Elegância que acompanha você.',
    ctaPrimary: { text: 'Explorar Coleção', link: '/catalogo' },
    ctaSecondary: { text: 'Ver Novidades', link: '/novidades' },
    image: '',
    enable3D: true
  },
  sections: [
    { id: 'categories', type: 'categories', title: 'Nossas Categorias', enabled: true, order: 1, config: { layout: 'grid-3' } },
    { id: 'featured', type: 'products', title: 'Em Destaque', enabled: true, order: 2, config: { source: 'featured', limit: 8 } },
    { id: 'bestsellers', type: 'products', title: 'Mais Vendidos', enabled: true, order: 3, config: { source: 'bestseller', limit: 8 } },
    { id: 'news', type: 'products', title: 'Novidades', enabled: true, order: 4, config: { source: 'new', limit: 8 } },
    { id: 'offers', type: 'products', title: 'Ofertas', enabled: true, order: 5, config: { source: 'promotion', limit: 8 } },
    { id: 'testimonials', type: 'testimonials', title: 'O que dizem nossos clientes', enabled: true, order: 6, config: {} },
    { id: 'benefits', type: 'benefits', title: 'Por que escolher a gente', enabled: true, order: 7, config: {} },
    { id: 'social', type: 'social', title: 'Siga-nos', enabled: true, order: 8, config: {} },
    { id: 'newsletter', type: 'newsletter', title: 'Receba novidades', enabled: true, order: 9, config: {} },
    { id: 'institutional', type: 'institutional', title: 'Sobre a Loja', enabled: true, order: 10, config: {} }
  ],
  banners: [],
  featuredProductIds: []
}

function generateId(prefix = ''): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).substring(2, 8)}`
}

function nowISO(): string {
  return new Date().toISOString()
}

// Default admin credentials: admin@admin.com / admin123
const DEFAULT_ADMIN_HASH = 'PBKDF2$100000$1b07e44b56a4b3f2cdc18b508228d860$b12d2a097dedbeea73f19890ad020d5c9ec9b2faa3a8cee5cc50ac22453965aa'
const DEFAULT_ADMIN_USER: User = {
  id: 'admin',
  name: 'Administrador',
  email: 'admin@admin.com',
  passwordHash: DEFAULT_ADMIN_HASH,
  role: 'admin',
  active: true,
  createdAt: new Date().toISOString(),
  addresses: []
}

// Default admin credentials: admin@gmail.com / admin123
const DEFAULT_ADMIN_HASH_2 = 'PBKDF2$100000$4a2f9db446ac0889d2aaecb1d929fdad$ce2084680348449eb20c968ba24fddad295f16037742af42a54599e48f39fe8d'
const DEFAULT_ADMIN_USER_2: User = {
  id: 'admin2',
  name: 'Administrador',
  email: 'admin@gmail.com',
  passwordHash: DEFAULT_ADMIN_HASH_2,
  role: 'admin',
  active: true,
  createdAt: new Date().toISOString(),
  addresses: []
}

export const useAppStore = create<AppState & {
  addProduct: (p: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Product
  updateProduct: (id: string, updates: Partial<Product>) => void
  deleteProduct: (id: string) => void
  addCategory: (c: Omit<CategoryConfig, 'id'>) => CategoryConfig
  updateCategory: (id: Category, updates: Partial<CategoryConfig>) => void
  deleteCategory: (id: Category) => void
  reorderCategories: (ids: Category[]) => void
  addSubcategory: (catId: Category, sc: Omit<SubcategoryConfig, 'id' | 'category'>) => SubcategoryConfig
  updateSubcategory: (catId: Category, scId: Subcategory, updates: Partial<SubcategoryConfig>) => void
  deleteSubcategory: (catId: Category, scId: Subcategory) => void
  updateHomepage: (updates: Partial<HomepageConfig>) => void
  reorderHomepageSections: (sectionIds: string[]) => void
  addBanner: (b: Omit<HomepageConfig['banners'][0], 'id'>) => HomepageConfig['banners'][0]
  updateBanner: (id: string, updates: Partial<HomepageConfig['banners'][0]>) => void
  deleteBanner: (id: string) => void
  registerUser: (data: { name: string; email: string; password: string }) => Promise<User>
  registerAndLogin: (data: { name: string; email: string; password: string }) => Promise<{ user: User; token: string }>
  loginUser: (email: string, password: string) => Promise<{ user: User; token: string } | null>
  loginAdmin: (email: string, password: string) => Promise<{ user: User; token: string } | null>
  logout: () => void
  updateUser: (id: string, updates: Partial<User>) => void
  deleteUser: (id: string) => void
  addMedia: (m: Omit<MediaFile, 'id' | 'createdAt'>) => MediaFile
  updateMedia: (id: string, updates: Partial<MediaFile>) => void
  deleteMedia: (id: string) => void
  addFinanceRecord: (r: Omit<FinancialRecord, 'id' | 'createdAt'>) => FinancialRecord
  deleteFinanceRecord: (id: string) => void
  addPromotion: (p: Omit<Promotion, 'id' | 'createdAt' | 'usedCount'>) => Promotion
  updatePromotion: (id: string, updates: Partial<Promotion>) => void
  deletePromotion: (id: string) => void
  addStockMovement: (m: Omit<StockMovement, 'id' | 'createdAt'>) => StockMovement
  updateStoreConfig: (cfg: Partial<StoreConfig>) => void
  toggleSidebar: () => void
  setTheme: (t: 'dark' | 'light') => void
  resetToDefaults: () => void
}>()(
  persist(
    (set, get) => ({
      products: [],
      categories: DEFAULT_CATEGORIES_CONFIG,
      homepage: DEFAULT_HOMEPAGE,
      users: [DEFAULT_ADMIN_USER, DEFAULT_ADMIN_USER_2],
      media: [],
      finance: [],
      promotions: [],
      stockMovements: [],
      storeConfig: DEFAULT_STORE,
      auth: { user: null, token: null, isAdmin: false },
      lastSync: 0,
      ui: { sidebarOpen: false, theme: 'dark' },

      addProduct: (productData) => {
        const now = nowISO()
        const newProduct: Product = {
          ...productData,
          id: generateId('p'),
          createdAt: now,
          updatedAt: now
        }
        set(state => ({ products: [...state.products, newProduct] }))
        broadcast('products:changed', { action: 'add', product: newProduct })
        return newProduct
      },

      updateProduct: (id, updates) => {
        set(state => ({
          products: state.products.map(p =>
            p.id === id ? { ...p, ...updates, updatedAt: nowISO() } : p
          )
        }))
        const product = get().products.find(p => p.id === id)
        if (product) broadcast('products:changed', { action: 'update', product })
      },

      deleteProduct: (id) => {
        set(state => ({ products: state.products.filter(p => p.id !== id) }))
        broadcast('products:changed', { action: 'delete', productId: id })
      },

      addCategory: (catData) => {
        const newCat: CategoryConfig = { ...catData, id: catData.id as Category }
        set(state => ({ categories: [...state.categories, newCat].sort((a, b) => a.order - b.order) }))
        broadcast('categories:changed', { action: 'add', category: newCat })
        return newCat
      },

      updateCategory: (id, updates) => {
        set(state => ({
          categories: state.categories.map(c =>
            c.id === id ? { ...c, ...updates } : c
          ).sort((a, b) => a.order - b.order)
        }))
        broadcast('categories:changed', { action: 'update', category: get().categories.find(c => c.id === id) })
      },

      deleteCategory: (id) => {
        const hasProducts = get().products.some(p => p.category === id)
        if (hasProducts) throw new Error('Categoria possui produtos vinculados')
        set(state => ({ categories: state.categories.filter(c => c.id !== id) }))
        broadcast('categories:changed', { action: 'delete', categoryId: id })
      },

      reorderCategories: (ids) => {
        set(state => ({
          categories: ids.map((id, i) => {
            const cat = state.categories.find(c => c.id === id)
            return cat ? { ...cat, order: i } : null
          }).filter(Boolean) as CategoryConfig[]
        }))
        broadcast('categories:changed', { action: 'reorder', categories: get().categories })
      },

      addSubcategory: (catId, scData) => {
        const newSc: SubcategoryConfig = { ...scData, id: scData.id as Subcategory, category: catId }
        set(state => ({
          categories: state.categories.map(c =>
            c.id === catId
              ? { ...c, subcategories: [...c.subcategories, newSc].sort((a, b) => a.order - b.order) }
              : c
          )
        }))
        broadcast('categories:changed', { action: 'subcategory:add', categoryId: catId, subcategory: newSc })
        return newSc
      },

      updateSubcategory: (catId, scId, updates) => {
        set(state => ({
          categories: state.categories.map(c =>
            c.id === catId
              ? { ...c, subcategories: c.subcategories.map(sc => sc.id === scId ? { ...sc, ...updates } : sc) }
              : c
          )
        }))
        broadcast('categories:changed', { action: 'subcategory:update', categoryId: catId, subcategory: get().categories.find(c => c.id === catId)?.subcategories.find(sc => sc.id === scId) })
      },

      deleteSubcategory: (catId, scId) => {
        const hasProducts = get().products.some(p => p.category === catId && p.subcategory === scId)
        if (hasProducts) throw new Error('Subcategoria possui produtos vinculados')
        set(state => ({
          categories: state.categories.map(c =>
            c.id === catId ? { ...c, subcategories: c.subcategories.filter(sc => sc.id !== scId) } : c
          )
        }))
        broadcast('categories:changed', { action: 'subcategory:delete', categoryId: catId, subcategoryId: scId })
      },

      updateHomepage: (updates) => {
        set(state => ({ homepage: { ...state.homepage, ...updates } }))
        broadcast('homepage:changed', { action: 'update', homepage: get().homepage })
      },

      reorderHomepageSections: (sectionIds) => {
        set(state => ({
          homepage: {
            ...state.homepage,
            sections: sectionIds.map((id, i) => {
              const sec = state.homepage.sections.find(s => s.id === id)
              return sec ? { ...sec, order: i } : null
            }).filter(Boolean) as HomepageSection[]
          }
        }))
        broadcast('homepage:changed', { action: 'reorder', homepage: get().homepage })
      },

      addBanner: (bannerData) => {
        const newBanner = { ...bannerData, id: generateId('b') }
        set(state => ({ homepage: { ...state.homepage, banners: [...state.homepage.banners, newBanner].sort((a, b) => a.order - b.order) } }))
        broadcast('homepage:changed', { action: 'banner:add', banner: newBanner })
        return newBanner
      },

      updateBanner: (id, updates) => {
        set(state => ({
          homepage: {
            ...state.homepage,
            banners: state.homepage.banners.map(b => b.id === id ? { ...b, ...updates } : b).sort((a, b) => a.order - b.order)
          }
        }))
        broadcast('homepage:changed', { action: 'banner:update', banner: get().homepage.banners.find(b => b.id === id) })
      },

      deleteBanner: (id) => {
        set(state => ({ homepage: { ...state.homepage, banners: state.homepage.banners.filter(b => b.id !== id) } }))
        broadcast('homepage:changed', { action: 'banner:delete', bannerId: id })
      },

registerUser: async (data) => {
        const { email, password, name } = data
        const normalizedEmail = email.toLowerCase().trim()
        const exists = get().users.some(u => u.email.toLowerCase() === normalizedEmail)
        if (exists) throw new Error('Email já cadastrado')
        
        const passwordHash = await hashPassword(password)
        const newUser: User = {
          id: generateId('u'),
          name: name.trim(),
          email: normalizedEmail,
          passwordHash,
          role: 'user',
          active: true,
          createdAt: nowISO(),
          addresses: []
        }
        set(state => ({ users: [...state.users, newUser] }))
        broadcast('users:changed', { action: 'add', user: newUser })
        return newUser
      },

      registerAndLogin: async (data) => {
        const newUser = await get().registerUser(data)
        const token = generateId('tk_')
        set(state => ({
          auth: { user: newUser, token, isAdmin: false }
        }))
        localStorage.setItem('joias-auth-token', token)
        localStorage.setItem('joias-auth-user', JSON.stringify(newUser))
        broadcast('users:changed', { action: 'login', user: newUser })
        return { user: newUser, token }
      },

      loginUser: async (email, password) => {
        const user = get().users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.active)
        if (!user || user.role !== 'user') return null
        const valid = await verifyPassword(password, user.passwordHash)
        if (!valid) return null
        
        const token = generateId('tk_')
        const updatedUser = { ...user, lastLoginAt: nowISO() }
        set(state => ({
          users: state.users.map(u => u.id === user.id ? updatedUser : u),
          auth: { user: updatedUser, token, isAdmin: false }
        }))
        broadcast('users:changed', { action: 'login', user: updatedUser })
        return { user: updatedUser, token }
      },

loginAdmin: async (email, password) => {
        // Check default admin users in users array
        const adminEmails = ['admin@admin.com', 'admin@gmail.com']
        const defaultAdmin = get().users.find(u => u.role === 'admin' && adminEmails.includes(u.email))
        if (defaultAdmin) {
          const valid = await verifyPassword(password, defaultAdmin.passwordHash)
          if (valid && adminEmails.includes(email)) {
            const token = generateId('tk_admin_')
            const adminUser = { ...defaultAdmin, lastLoginAt: nowISO() }
            set(state => ({ auth: { user: adminUser, token, isAdmin: true } }))
            return { user: adminUser, token }
          }
        }

        const envEmail = import.meta.env.VITE_ADMIN_EMAIL
        const envHash = import.meta.env.VITE_ADMIN_PASSWORD_HASH
        
        if (!envEmail || !envHash) {
          const stored = localStorage.getItem('joias-admin-credentials')
          if (stored) {
            const creds = JSON.parse(stored)
            const valid = await verifyPassword(password, creds.passwordHash)
            if (valid && email === creds.email) {
              const token = generateId('tk_admin_')
              const adminUser: User = {
                id: 'admin',
                name: 'Administrador',
                email: creds.email,
                passwordHash: creds.passwordHash,
                role: 'admin',
                active: true,
                createdAt: nowISO()
              }
              set(state => ({ auth: { user: adminUser, token, isAdmin: true } }))
              return { user: adminUser, token }
            }
          }
          return null
        }
        
        const valid = await verifyPassword(password, envHash)
        if (!valid || email !== envEmail) return null
        
        const token = generateId('tk_admin_')
        const adminUser: User = {
          id: 'admin',
          name: 'Administrador',
          email: envEmail,
          passwordHash: envHash,
          role: 'admin',
          active: true,
          createdAt: nowISO()
        }
        set(state => ({ auth: { user: adminUser, token, isAdmin: true } }))
        return { user: adminUser, token }
      },

      logout: () => {
        set(state => ({ auth: { user: null, token: null, isAdmin: false } }))
      },

      updateUser: (id, updates) => {
        set(state => ({
          users: state.users.map(u => u.id === id ? { ...u, ...updates } : u)
        }))
        broadcast('users:changed', { action: 'update', user: get().users.find(u => u.id === id) })
      },

      deleteUser: (id) => {
        if (id === 'admin') throw new Error('Não é possível excluir o administrador')
        set(state => ({ users: state.users.filter(u => u.id !== id) }))
        broadcast('users:changed', { action: 'delete', userId: id })
      },

      addMedia: (mediaData) => {
        const newMedia: MediaFile = { ...mediaData, id: generateId('m'), createdAt: nowISO() }
        set(state => ({ media: [...state.media, newMedia] }))
        broadcast('media:changed', { action: 'add', media: newMedia })
        return newMedia
      },

      updateMedia: (id, updates) => {
        set(state => ({ media: state.media.map(m => m.id === id ? { ...m, ...updates } : m) }))
        broadcast('media:changed', { action: 'update', media: get().media.find(m => m.id === id) })
      },

      deleteMedia: (id) => {
        const media = get().media.find(m => m.id === id)
        if (media?.usedBy.length) throw new Error('Mídia está em uso')
        set(state => ({ media: state.media.filter(m => m.id !== id) }))
        broadcast('media:changed', { action: 'delete', mediaId: id })
      },

      addFinanceRecord: (recordData) => {
        const newRecord: FinancialRecord = { ...recordData, id: generateId('f'), createdAt: nowISO() }
        set(state => ({ finance: [...state.finance, newRecord] }))
        broadcast('finance:changed', { action: 'add', record: newRecord })
        return newRecord
      },

      deleteFinanceRecord: (id) => {
        set(state => ({ finance: state.finance.filter(r => r.id !== id) }))
        broadcast('finance:changed', { action: 'delete', recordId: id })
      },

      getTotalIncome: () => {
        const { finance } = get()
        return finance
          .filter(r => r.type === 'income')
          .reduce((sum, r) => sum + r.amount, 0)
      },

      getTotalExpenses: () => {
        const { finance } = get()
        return finance
          .filter(r => r.type === 'expense')
          .reduce((sum, r) => sum + r.amount, 0)
      },

      getProfit: () => {
        const { finance } = get()
        const income = finance.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0)
        const expenses = finance.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0)
        return income - expenses
      },

      addPromotion: (promoData) => {
        const newPromo: Promotion = { ...promoData, id: generateId('pr'), usedCount: 0, createdAt: nowISO() }
        set(state => ({ promotions: [...state.promotions, newPromo] }))
        broadcast('promotions:changed', { action: 'add', promotion: newPromo })
        return newPromo
      },

      updatePromotion: (id, updates) => {
        set(state => ({ promotions: state.promotions.map(p => p.id === id ? { ...p, ...updates } : p) }))
        broadcast('promotions:changed', { action: 'update', promotion: get().promotions.find(p => p.id === id) })
      },

      deletePromotion: (id) => {
        set(state => ({ promotions: state.promotions.filter(p => p.id !== id) }))
        broadcast('promotions:changed', { action: 'delete', promotionId: id })
      },

      addStockMovement: (movementData) => {
        const newMovement: StockMovement = { ...movementData, id: generateId('sm'), createdAt: nowISO() }
        set(state => ({ stockMovements: [...state.stockMovements, newMovement] }))
        return newMovement
      },

      updateStoreConfig: (cfg) => {
        set(state => ({ storeConfig: { ...state.storeConfig, ...cfg } }))
        broadcast('settings:changed', { action: 'update', config: get().storeConfig })
      },

      toggleSidebar: () => set(state => ({ ui: { ...state.ui, sidebarOpen: !state.ui.sidebarOpen } })),
      setTheme: (t) => set(state => ({ ui: { ...state.ui, theme: t } })),

resetToDefaults: () => {
        const defaults: Product[] = DEFAULT_PRODUCTS.map(p => ({ ...p }))
        set({
          products: defaults,
          categories: DEFAULT_CATEGORIES_CONFIG,
          homepage: DEFAULT_HOMEPAGE,
          users: [DEFAULT_ADMIN_USER, DEFAULT_ADMIN_USER_2],
          media: [],
          finance: [],
          promotions: [],
          stockMovements: [],
          storeConfig: DEFAULT_STORE,
          auth: { user: null, token: null, isAdmin: false },
          lastSync: Date.now()
        })
        localStorage.removeItem('joias-products')
        broadcast('full:sync', { action: 'reset' })
      }
    }),
    {
      name: 'joias-app',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        products: state.products,
        categories: state.categories,
        homepage: state.homepage,
        users: state.users,
        media: state.media,
        finance: state.finance,
        promotions: state.promotions,
        stockMovements: state.stockMovements,
        storeConfig: state.storeConfig,
        ui: state.ui
      }),
onRehydrateStorage: () => (state) => {
        if (!state) return
        if (state.products.length === 0) {
          state.products = DEFAULT_PRODUCTS.map(p => ({ ...p }))
        }
        if (state.categories.length === 0) {
          state.categories = DEFAULT_CATEGORIES_CONFIG
        }
        if (!state.homepage.sections.length) {
          state.homepage = DEFAULT_HOMEPAGE
        }
        // Restore default admin users if missing
        const adminEmails = ['admin@admin.com', 'admin@gmail.com']
        const hasAdmin = state.users.some(u => adminEmails.includes(u.email))
        if (!hasAdmin) {
          state.users = [...state.users, DEFAULT_ADMIN_USER, DEFAULT_ADMIN_USER_2]
        }
        subscribe('products:changed', (payload) => {
          const { action, product, productId } = payload as any
          if (action === 'add' && product) {
            set(state => ({ products: [...state.products, product] }))
          } else if (action === 'update' && product) {
            set(state => ({ products: state.products.map(p => p.id === product.id ? product : p) }))
          } else if (action === 'delete' && productId) {
            set(state => ({ products: state.products.filter(p => p.id !== productId) }))
          }
        })
        subscribe('categories:changed', () => {
          set(state => ({ categories: get().categories }))
        })
        subscribe('homepage:changed', () => {
          set(state => ({ homepage: get().homepage }))
        })
        subscribe('users:changed', () => {
          set(state => ({ users: get().users }))
        })
        subscribe('media:changed', () => {
          set(state => ({ media: get().media }))
        })
        subscribe('finance:changed', () => {
          set(state => ({ finance: get().finance }))
        })
        subscribe('settings:changed', () => {
          set(state => ({ storeConfig: get().storeConfig }))
        })
      }
    }
  )
)

const get = useAppStore.getState

