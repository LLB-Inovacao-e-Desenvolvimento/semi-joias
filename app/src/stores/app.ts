// @ts-nocheck
// @ts-nocheck
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { PERSIST_VERSION, mergePersistedState, sanitizePersistedState } from './persist-migration'
import type { Product, Category, Subcategory, Badge, StoreConfig } from '@/types'
import { PRODUCTS as DEFAULT_PRODUCTS } from '@/data/products'
import { CATEGORIES as DEFAULT_CATEGORIES, SUBCATEGORIES as DEFAULT_SUBCATEGORIES } from '@/config/navigation'
import { STORE as DEFAULT_STORE } from '@/config/store'
import { broadcast, subscribe, type SyncMessageType } from '@/lib/sync'
import * as authClient from '@/lib/auth-client'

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
  type: 'hero' | 'banners' | 'categories' | 'products' | 'benefits' | 'social' | 'newsletter' | 'institutional'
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
  }
  sections: HomepageSection[]
  banners: Array<{ id: string; image: string; link: string; alt: string; enabled: boolean; order: number }>
  featuredProductIds: string[]
}

/**
 * Usuario no cache de UI.
 *
 * `passwordHash` foi REMOVIDO do tipo. Nao e descuido: ele nao pode existir
 * aqui, porque este objeto inteiro e serializado em `localStorage` pela
 * persistencia do Zustand. Enquanto o campo existisse no tipo, qualquer
 * `JSON.stringify(user)` o levaria para o disco do visitante -- e foi
 * exatamente isso que colocava o hash de senha de cada cliente no navegador de
 * cada cliente (S-03).
 *
 * Como a senha nunca vem mais do servidor (`toPublicUser` em
 * `server/auth/session.ts` a omite), o tipo fica honesto.
 */
export interface User {
  id: string
  name: string
  email: string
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
  storeConfig: StoreConfig & { lowStockThreshold?: number; homepage?: HomepageConfig }
  /**
   * `true` quando a configuracao publica ja foi buscada no servidor (sucesso
   * OU falha). O painel usa isso para nao aceitar digitacao antes da
   * hidratacao: uma edicao feita antes do `GET /api/store-config` seria
   * sobrescrita pela resposta do servidor.
   */
  configHydrated: boolean
  /**
   * `true` depois que a lista de usuarios foi buscada em `/api/admin/users`.
   *
   * A listagem vem do BANCO (fonte de verdade). Antes de hidratar, a tela
   * mostra um estado de carregamento em vez de "Nenhum usuario encontrado" —
   * que era o sintoma do bug: um array vazio, nunca populado.
   */
  usersHydrated: boolean
  /**
   * Estado de sessao DERIVADO, usado apenas para renderizar a UI.
   *
   * `token` sumiu: o token vive em um cookie HttpOnly e nao e legivel por
   * JavaScript. `isAdmin` continua aqui por conveniência de render, mas
   * deliberadamente NAO e autoridade -- quem autoriza e `requireAdmin`, que
   * le `users.role` no banco. Se alguem editar `joias-app` no localStorage para
   * `isAdmin: true`, a tela pode mostrar o menu admin e nenhuma API vai
   * responder.
   *
   * A populacao deste objeto passa a vir de `/api/auth/session`, nunca de
   * `localStorage`.
   */
  auth: {
    user: User | null
    isAdmin: boolean
    /** `true` enquanto a consulta ao servidor nao respondeu. Evita piscar a UI. */
    loading: boolean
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
  },
  sections: [
    { id: 'categories', type: 'categories', title: 'Nossas Categorias', enabled: true, order: 1, config: { layout: 'grid-3' } },
    { id: 'featured', type: 'products', title: 'Em Destaque', enabled: true, order: 2, config: { source: 'featured', limit: 8 } },
    { id: 'bestsellers', type: 'products', title: 'Mais Vendidos', enabled: true, order: 3, config: { source: 'bestseller', limit: 8 } },
    { id: 'news', type: 'products', title: 'Novidades', enabled: true, order: 4, config: { source: 'new', limit: 8 } },
    { id: 'offers', type: 'products', title: 'Ofertas', enabled: true, order: 5, config: { source: 'promotion', limit: 8 } },
    { id: 'benefits', type: 'benefits', title: 'Por que escolher a gente', enabled: true, order: 6, config: {} },
    { id: 'social', type: 'social', title: 'Siga-nos', enabled: true, order: 8, config: {} },
    { id: 'newsletter', type: 'newsletter', title: 'Receba novidades', enabled: true, order: 9, config: {} },
    { id: 'institutional', type: 'institutional', title: 'Sobre a Loja', enabled: true, order: 10, config: {} }
  ],
  banners: [],
  featuredProductIds: []
}

/**
 * Normaliza a homepage vinda do servidor sobre os defaults.
 *
 * O servidor guarda `homepage` como JSON livre dentro de `store_config.data`.
 * Um payload antigo ou parcial nao pode apagar campos que a UI espera, entao o
 * merge e campo a campo no hero e por array no restante. `sections` vazio cai
 * para os defaults porque o editor nao permite remover todas as secoes.
 */
export function mergeHomepageConfig(raw: unknown): HomepageConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return DEFAULT_HOMEPAGE

  const incoming = raw as Partial<HomepageConfig> & {
    hero?: Partial<HomepageConfig['hero']> & {
      ctaPrimary?: Partial<HomepageConfig['hero']['ctaPrimary']>
      ctaSecondary?: Partial<HomepageConfig['hero']['ctaSecondary']>
    }
  }
  const hero = incoming.hero && typeof incoming.hero === 'object' ? incoming.hero : {}
  const ctaPrimary = hero.ctaPrimary && typeof hero.ctaPrimary === 'object' ? hero.ctaPrimary : {}
  const ctaSecondary = hero.ctaSecondary && typeof hero.ctaSecondary === 'object' ? hero.ctaSecondary : {}

  return {
    hero: {
      title: typeof hero.title === 'string' ? hero.title : DEFAULT_HOMEPAGE.hero.title,
      subtitle: typeof hero.subtitle === 'string' ? hero.subtitle : DEFAULT_HOMEPAGE.hero.subtitle,
      ctaPrimary: {
        text: typeof ctaPrimary.text === 'string' ? ctaPrimary.text : DEFAULT_HOMEPAGE.hero.ctaPrimary.text,
        link: typeof ctaPrimary.link === 'string' ? ctaPrimary.link : DEFAULT_HOMEPAGE.hero.ctaPrimary.link,
      },
      ctaSecondary: {
        text: typeof ctaSecondary.text === 'string' ? ctaSecondary.text : DEFAULT_HOMEPAGE.hero.ctaSecondary.text,
        link: typeof ctaSecondary.link === 'string' ? ctaSecondary.link : DEFAULT_HOMEPAGE.hero.ctaSecondary.link,
      },
      image: typeof hero.image === 'string' ? hero.image : DEFAULT_HOMEPAGE.hero.image,
    },
    sections:
      Array.isArray(incoming.sections) && incoming.sections.length > 0
        ? (incoming.sections as HomepageSection[])
        : DEFAULT_HOMEPAGE.sections,
    banners: Array.isArray(incoming.banners)
      ? (incoming.banners as HomepageConfig['banners'])
      : DEFAULT_HOMEPAGE.banners,
    featuredProductIds: Array.isArray(incoming.featuredProductIds)
      ? incoming.featuredProductIds.filter((id): id is string => typeof id === 'string')
      : DEFAULT_HOMEPAGE.featuredProductIds,
  }
}

function generateId(prefix = ''): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).substring(2, 8)}`
}

function nowISO(): string {
  return new Date().toISOString()
}

/**
 * Sequenciador das hidratacoes do catalogo. Cada chamada pega um numero; a
 * resposta so e aplicada se ainda for a mais recente. Isto impede que um
 * fetch antecipado (ex.: boot) resolvido DEPOIS de um sync disparado por uma
 * edicao do admin regrave o preco antigo por cima do novo.
 */
let catalogRequestSeq = 0

/**
 * O mock de `src/data/products.ts` existe APENAS para desenvolvimento
 * offline (sem DATABASE_URL a API responde 500/economica). Em producao ele
 * nunca pode virar catalogo: preco ficticio nao e preco de venda.
 */
const IS_DEV =
  typeof import.meta !== 'undefined' && (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true

/** Lê `{ data }` ou `{ error }` das rotas de API, sem quebrar em 204/HTML. */
async function readApiPayload<T>(response: Response): Promise<T | undefined> {
  if (response.status === 204) return undefined
  const body = (await response.json().catch(() => undefined)) as
    | { data?: T; error?: { message?: string } | string }
    | undefined
  return body && 'data' in body ? body.data : (body as T | undefined)
}

/** Extrai a mensagem de erro padronizada da API (`{ error: { message } }`). */
function apiErrorMessage(payload: unknown, fallback: string): string {
  const err = (payload as { error?: { message?: string } | string } | undefined)?.error
  if (typeof err === 'string' && err) return err
  if (err && typeof err === 'object' && typeof err.message === 'string') return err.message
  return fallback
}

/**
 * Remove as chaves de autenticacao legadas do localStorage.
 *
 * `joias-auth-token` era um token que o proprio JavaScript lia e escrevia --
 * dispensavel e perigoso. `joias-auth-user` guardava o objeto de usuario
 * inteiro, incluindo `passwordHash`, e era a fonte de autoridade do
 * `ProtectedRoute`. `joias-admin-credentials` guardava o hash da senha do
 * admin, que a tela de configuracoes escrevia sem que o login deixasse de
 * usa-lo (F-01).
 *
 * A funcao e chamada no logout e no boot. Nao e suficiente para a seguranca --
 * quem chamar pode simplesmente escrever de novo -- mas remove o passivo de
 * hashes de senha que sobraram no disco de quem usou a versao anterior.
 */
function clearLegacyAuthStorage(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem('joias-auth-token')
    localStorage.removeItem('joias-auth-user')
    localStorage.removeItem('joias-admin-credentials')
  } catch {
    // Safari em modo privado lanca em `localStorage`. Nao e motivo para
    // interromper o logout: o cookie ja foi revogado no servidor.
  }
}

/**
 * NAO existe usuario administrador padrao neste arquivo.
 *
 * Antes havia dois admins com senha padrao e o hash PBKDF2 completo escrito
 * como literal no codigo. Como o Vite empacota `src/` em `dist/assets/*.js`,
 * esses hashes viravam texto publico: qualquer visitante podia extrair o hash
 * e, pior, o `onRehydrateStorage` recriava os admins a cada carga da pagina,
 * mesmo apos o usuario apaga-los do armazenamento (S-01, S-05).
 *
 * O administrador agora e um registro em `users`, criado por
 * `npm run db:seed:admin`, que le a senha do ambiente. Nenhuma senha padrao
 * existe no produto.
 *
 * O array `users` abaixo e um cache de UI para a listagem em
 * `/admin/usuarios`. Ele e preenchido por `hydrateUsers`, que le
 * `GET /api/admin/users` — a fonte de verdade e o BANCO. Nao participa de
 * autenticacao nem de autorizacao: o `role` exibido ali reflete o que o
 * servidor devolveu, e `updateUser`/`deleteUser` gravam no servidor antes de
 * mexer no estado local.
 */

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
  /**
   * Carrega a lista de usuarios do servidor (`GET /api/admin/users`).
   * Unico populador de `users`: a fonte de verdade e o banco.
   */
  hydrateUsers: () => Promise<void>
  /** Atualiza usuario no SERVIDOR e so entao reflete no estado local. */
  updateUser: (id: string, updates: Partial<User>) => Promise<void>
  /** Exclui usuario no SERVIDOR e so entao reflete no estado local. */
  deleteUser: (id: string) => Promise<void>
  addMedia: (m: Omit<MediaFile, 'id' | 'createdAt'>) => MediaFile
  updateMedia: (id: string, updates: Partial<MediaFile>) => void
  deleteMedia: (id: string) => void
  addFinanceRecord: (r: Omit<FinancialRecord, 'id' | 'createdAt'>) => FinancialRecord
  deleteFinanceRecord: (id: string) => void
  addPromotion: (p: Omit<Promotion, 'id' | 'createdAt' | 'usedCount'>) => Promotion
  updatePromotion: (id: string, updates: Partial<Promotion>) => void
  deletePromotion: (id: string) => void
  addStockMovement: (m: Omit<StockMovement, 'id' | 'createdAt'>) => StockMovement
  updateStoreConfig: (cfg: Partial<StoreConfig> & { homepage?: HomepageConfig }) => Promise<void>
  hydrateStoreConfig: () => Promise<void>
  hydrateCatalog: () => Promise<void>
  toggleSidebar: () => void
  setTheme: (t: 'dark' | 'light') => void
  resetToDefaults: () => void

  /** Descobre a sessao em `/api/auth/session`. Unico populador de `auth`. */
  hydrateSession: () => Promise<void>
  /** Login real, unico caminho para admin ou cliente. */
  loginWithPassword: (email: string, password: string) => Promise<User>
  registerAndLogin: (data: { name: string; email: string; password: string }) => Promise<User>
  /** Revoga no servidor e depois limpa o estado local. */
  logout: () => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  /** 403 do servidor significa "role no banco nao e admin". */
  verifyAdminAccess: () => Promise<boolean>
}>()(
  persist(
    (set, get) => ({
      products: [],
      categories: DEFAULT_CATEGORIES_CONFIG,
      homepage: DEFAULT_HOMEPAGE,
      // Sem admins padrao. A lista vem do servidor; ver `hydrateSession`.
      users: [],
      media: [],
      finance: [],
      promotions: [],
      stockMovements: [],
      storeConfig: DEFAULT_STORE,
      configHydrated: false,
      usersHydrated: false,
      auth: { user: null, isAdmin: false, loading: true },
      lastSync: 0,
      ui: { sidebarOpen: false, theme: 'dark' },

      /**
       * Escreve produto no servidor PRIMEIRO, depois reflete no estado local.
       *
       * A versao anterior era otimista: aplicava no estado e tentava o POST.
       * Como o id era gerado no cliente (`generateId`) e no servidor
       * (`p${Date.now()}`) ao mesmo tempo, o produto existia com DOIS ids
       * diferentes — edicoes seguintes miravam o id local e o PUT nao achava
       * linha nenhuma. Agora quem gera o id e quem manda no produto e o
       * servidor; o estado local adota o objeto retornado.
       */
      addProduct: async (productData) => {
        const response = await fetch('/api/admin/products', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(productData),
        })
        const payload = await readApiPayload<Product>(response)
        if (!response.ok || !payload) {
          throw new Error(apiErrorMessage(payload, 'Falha ao criar produto no servidor'))
        }
        const newProduct = payload
        set(state => ({ products: [...state.products, newProduct] }))
        broadcast('products:changed', { action: 'add', product: newProduct })
        return newProduct
      },

      /**
       * Atualiza produto no servidor PRIMEIRO; so reflete se durou.
       *
       * Duas falhas da versao anterior eliminadas aqui:
       * 1. Otimismo: o estado recebia o novo preco ANTES do PUT. Se o PUT
       *    falhasse, o "rollback" REAPLICAVA o mesmo novo preco (bug), entao
       *    o admin via a alteracao mesmo sem nada ter sido gravado.
       * 2. A resposta da API era ignorada. Agora o estado recebe EXATAMENTE o
       *    produto que o servidor persistiu e devolveu — preco ja no
       *    contrato publico (reais).
       */
      updateProduct: async (id, updates) => {
        const response = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(updates),
        })
        const payload = await readApiPayload<Product>(response)
        if (!response.ok || !payload) {
          throw new Error(apiErrorMessage(payload, 'Falha ao atualizar produto no servidor'))
        }

        set(state => ({
          products: state.products.map(p => (p.id === id ? payload : p)),
        }))

        broadcast('products:changed', { action: 'update', product: payload })
      },

      deleteProduct: async (id) => {
        const response = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
          method: 'DELETE',
          credentials: 'include',
        })
        if (!response.ok) {
          const payload = await response.json().catch(() => undefined)
          throw new Error(apiErrorMessage(payload, 'Falha ao excluir produto no servidor'))
        }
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
        let updatedCategory: CategoryConfig | undefined
        set(state => {
          const newCategories = state.categories.map(c =>
            c.id === id ? { ...c, ...updates } : c
          ).sort((a, b) => a.order - b.order)
          updatedCategory = newCategories.find(c => c.id === id)
          return { categories: newCategories }
        })
        if (updatedCategory) broadcast('categories:changed', { action: 'update', category: updatedCategory })
      },

      deleteCategory: (id) => {
        const hasProducts = get().products.some(p => p.category === id)
        if (hasProducts) throw new Error('Categoria possui produtos vinculados')
        let deletedCategoryId: string
        set(state => {
          deletedCategoryId = id
          return { categories: state.categories.filter(c => c.id !== id) }
        })
        broadcast('categories:changed', { action: 'delete', categoryId: deletedCategoryId })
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

      /**
       * Reordena as secoes da homepage.
       *
       * `sectionIds` e a nova ordem. Secoes que NAO aparecem na lista sao
       * preservadas no fim (em vez de sumir): antes, um id faltando apagava a
       * secao da configuracao. A ordem e reescrita de 1..n para ficar
       * coerente com os valores salvos pelo editor.
       */
      reorderHomepageSections: (sectionIds) => {
        set(state => {
          const byId = new Map(state.homepage.sections.map(s => [s.id, s]))
          const ordered = sectionIds.map(id => byId.get(id)).filter(Boolean) as HomepageSection[]
          const missing = state.homepage.sections.filter(s => !sectionIds.includes(s.id))
          const sections = [...ordered, ...missing].map((s, i) => ({ ...s, order: i + 1 }))
          return { homepage: { ...state.homepage, sections } }
        })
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

/**
       * Descobre a sessao no servidor. Chame uma vez, na montagem do app.
       *
       * Este e o unico ponto que preenche `auth`. Tudo o mais consome o que
       * aqui foi resolvido a partir de `sessions JOIN users`.
       */
      hydrateSession: async () => {
        try {
          const user = await authClient.fetchSession()
          set({
            auth: {
              user: user as User | null,
              isAdmin: user?.role === 'admin',
              loading: false,
            },
          })
        } catch {
          set({ auth: { user: null, isAdmin: false, loading: false } })
        }
      },

      /** Login real. `loginAdmin` e `loginUser` viraram o mesmo endpoint. */
      loginWithPassword: async (email, password) => {
        const user = await authClient.login(email, password)
        set({ auth: { user: user as User, isAdmin: user.role === 'admin', loading: false } })
        return user
      },

      /**
       * Registro real no servidor.
       *
       * `role` nao e parametro: o endpoint `/api/auth/register` fixa `user` no
       * banco e ignora o que o cliente mandar. Nao ha caminho no cliente para
       * criar admin.
       */
      registerAndLogin: async (data) => {
        const user = await authClient.register(data.name, data.email, data.password)
        set({ auth: { user: user as User, isAdmin: user.role === 'admin', loading: false } })
        return user
      },

      /**
       * Logout real: revoga no banco e THEN limpa o estado local.
       *
       * A ordem e o ponto. Limpar so o estado local deixaria a sessao valida no
       * servidor ate o TTL, e o cookie continuaria aceito. Se a chamada
       * falhar, o estado local e limpo de todo modo -- senao o usuario fica
       * preso numa tela de "logado" que nao corresponde a nada.
       */
      logout: async () => {
        try {
          await authClient.logout()
        } catch {
          // Falha de rede nao pode impedir o usuario de sair da tela.
        }
        clearLegacyAuthStorage()
        set({ auth: { user: null, isAdmin: false, loading: false } })
      },

      /**
       * Troca de senha no servidor.
       *
       * Lanca `AuthError` para a tela tratar. Nao existe mais gravacao em
       * `joias-admin-credentials`: e o que fazia F-01.
       */
      changePassword: async (currentPassword, newPassword) => {
        await authClient.changePassword(currentPassword, newPassword)
      },

      /**
       * Confirma autorizacao real no servidor.
       *
       * Usado pelo `AdminRoute`. Um `403` aqui significa que o `role` no banco
       * nao e admin, por mais que o `localStorage` diga o contrario.
       */
      verifyAdminAccess: async () => {
        const user = await authClient.verifyAdminAccess()
        if (!user) {
          set({ auth: { user: null, isAdmin: false, loading: false } })
          return false
        }
        set({ auth: { user: user as User, isAdmin: true, loading: false } })
        return true
      },

      /**
       * Carrega a lista de usuarios do BANCO.
       *
       * Este era o ponto quebrado da aba "Usuarios": `users` nascia `[]` e
       * nenhum endpoint o populava — so o `localStorage` (vazio em producao)
       * escrevia ali. Agora a lista vem de `GET /api/admin/users`, que exige
       * `role = 'admin'` no banco.
       *
       * Semantica:
       * - 200 com array: substitui a lista inteira (mesmo vazio = banco vazio).
       * - 401/403/erro/rede: NAO inventa usuario; mantem o que havia e marca
       *   a hidratacao como concluida para a tela nao ficar travada.
       */
      hydrateUsers: async () => {
        try {
          const response = await fetch('/api/admin/users', {
            method: 'GET',
            credentials: 'include',
            headers: { 'cache-control': 'no-cache' },
          })
          if (!response.ok) {
            console.warn(`[hydrateUsers] GET /api/admin/users respondeu ${response.status}; mantendo lista atual.`)
            set({ usersHydrated: true })
            return
          }
          const payload = (await response.json().catch(() => null)) as { data?: User[] } | null
          if (payload && Array.isArray(payload.data)) {
            set({ users: payload.data, usersHydrated: true })
          } else {
            console.warn('[hydrateUsers] Resposta invalida do servidor; mantendo lista atual.')
            set({ usersHydrated: true })
          }
        } catch {
          console.warn('[hydrateUsers] Falha de rede ao consultar /api/admin/users; mantendo lista atual.')
          set({ usersHydrated: true })
        }
      },

      /**
       * Atualiza usuario no SERVIDOR e so entao reflete no estado local.
       *
       * A versao anterior mutava o array local e avisava as outras abas com
       * `broadcast('users:changed')` — o que fazia a tela "confirmar" uma
       * alteracao que nunca chegava ao banco (o usuario voltava ao estado
       * anterior no proximo reload). Agora o servidor e a fonte de verdade: o
       * estado local so muda depois do `200`.
       */
      updateUser: async (id, updates) => {
        const response = await fetch('/api/admin/users', {
          method: 'PUT',
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id, ...updates }),
        })
        const payload = await readApiPayload<User>(response)
        if (!response.ok || !payload) {
          throw new Error(apiErrorMessage(payload, 'Falha ao atualizar usuário no servidor'))
        }
        set(state => ({
          users: state.users.map(u => (u.id === id ? { ...u, ...payload } : u)),
        }))
        broadcast('users:changed', { action: 'update', user: payload })
      },

      /**
       * Exclui usuario no SERVIDOR e so entao reflete no estado local.
       * Mesma regra do `updateUser`: nada muda na tela antes do `200`.
       */
      deleteUser: async (id) => {
        if (id === 'admin') throw new Error('Não é possível excluir o administrador')
        const response = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}`, {
          method: 'DELETE',
          credentials: 'include',
        })
        if (!response.ok) {
          const payload = await readApiPayload<{ id: string }>(response)
          throw new Error(apiErrorMessage(payload, 'Falha ao excluir usuário no servidor'))
        }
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

      updateStoreConfig: async (cfg) => {
        const previous = get().storeConfig

        // Atualiza de forma otimista para feedback imediato na UI.
        set(state => ({ storeConfig: { ...state.storeConfig, ...cfg } }))
        broadcast('settings:changed', { action: 'update', config: get().storeConfig })

        // Persiste no servidor e aguarda a confirmação.
        let response: Response
        try {
          response = await fetch('/api/store-config', {
            method: 'PUT',
            credentials: 'include',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ data: get().storeConfig }),
          })
        } catch (err) {
          // Falha de rede: reverte o estado otimista e propaga o erro.
          set({ storeConfig: previous })
          broadcast('settings:changed', { action: 'revert', config: previous })
          throw err instanceof Error ? err : new Error('Erro de rede ao salvar configurações da loja')
        }

        if (!response.ok) {
          // Erro do servidor (403, 500, etc.): reverte e propaga a mensagem do servidor.
          const serverMessage = await response.text().catch(() => '')
          const message = serverMessage || `Erro do servidor (${response.status}) ao salvar configurações da loja`
          set({ storeConfig: previous })
          broadcast('settings:changed', { action: 'revert', config: previous })
          throw new Error(message)
        }
      },

      hydrateStoreConfig: async () => {
        try {
          const response = await fetch('/api/store-config', {
            method: 'GET',
            credentials: 'include',
            headers: { 'cache-control': 'no-cache' },
          })
          if (!response.ok) {
            set({ configHydrated: true })
            return
          }
          const payload = (await response.json()) as {
            config?: Partial<StoreConfig> & { homepage?: unknown }
          }
          if (payload?.config) {
            // O editor e a home publica leem o `homepage` de TOPO. Antes, o
            // valor vindo do banco era gravado apenas em `storeConfig.homepage`
            // e nunca chegava la — por isso as edicoes salvas nao apareciam.
            const nextHomepage =
              payload.config.homepage !== undefined
                ? mergeHomepageConfig(payload.config.homepage)
                : null
            set(state => {
              const nextStoreConfig = { ...state.storeConfig, ...payload.config }
              if (nextHomepage) nextStoreConfig.homepage = nextHomepage
              return nextHomepage
                ? { storeConfig: nextStoreConfig, homepage: nextHomepage, configHydrated: true }
                : { storeConfig: nextStoreConfig, configHydrated: true }
            })
          } else {
            set({ configHydrated: true })
          }
        } catch {
          // Sem network ou endpoint indisponivel: mantem o que esta no cache.
          // O painel nao pode ficar travado esperando uma hidratacao que nao
          // vai acontecer.
          set({ configHydrated: true })
        }
      },

      /**
       * A API publica e a fonte de verdade do catalogo. Semantica por cenario:
       *
       * - 200 com array valido (MESMO VAZIO): autoridade final. Substitui o
       *   estado inteiro. Um banco vazio significa "loja sem produtos", nao
       *   "mostre o mock" — exibir preco ficcional como preco vigente era o
       *   bug original.
       * - Erro HTTP, JSON invalido ou falha de rede: NAO esvazia a loja.
       *   Mantem o ultimo estado conhecido (cached/persistido) e registra o
       *   motivo no console. Dado velho e melhor que loja em branco numa
       *   falha transitoria — mas dado INVENTADO nunca entra aqui: o mock so
       *   existe como bootstrap de desenvolvimento offline (ver IS_DEV).
       * - Resposta fora de ordem (poll lento resolvendo depois de um sync
       *   mais novo): descartada pelo sequenciador; o valor mais recente
       *   nunca e sobrescrito pelo mais antigo.
       */
      hydrateCatalog: async () => {
        const seq = ++catalogRequestSeq
        const isStale = () => seq !== catalogRequestSeq
        try {
          const response = await fetch('/api/products', {
            method: 'GET',
            credentials: 'include',
            headers: { 'cache-control': 'no-cache' },
          })
          if (response.ok) {
            const payload = (await response.json().catch(() => null)) as { data?: Product[] } | null
            if (!payload || !Array.isArray(payload.data)) {
              console.warn('[hydrateCatalog] Resposta da API publica invalida; mantendo catalogo atual.')
            } else if (!isStale()) {
              set({ products: payload.data })
            }
          } else {
            console.warn(`[hydrateCatalog] GET /api/products respondeu ${response.status}; mantendo catalogo atual.`)
          }
          if (isStale()) return
          const catRes = await fetch('/api/categories', {
            method: 'GET',
            credentials: 'include',
          })
          if (catRes.ok && !isStale()) {
            const payload = (await catRes.json().catch(() => null)) as { data?: Category[] } | null
            if (payload?.data && payload.data.length > 0) {
              const cats = payload.data.map((c: any) => ({
                id: c.id as Category,
                name: c.name,
                description: c.description || '',
                image: c.image || '',
                order: c.order ?? 0,
                featured: c.featured || false,
                active: c.active !== false,
                subcategories: [],
              }))
              set({ categories: cats as CategoryConfig[] })
            }
          }
        } catch {
          // Falha de rede: mantem o catalogo atual. NUNCA injeta o mock aqui.
          console.warn('[hydrateCatalog] Falha de rede ao consultar a API publica; mantendo catalogo atual.')
        }
      },

      toggleSidebar: () => set(state => ({ ui: { ...state.ui, sidebarOpen: !state.ui.sidebarOpen } })),
      setTheme: (t) => set(state => ({ ui: { ...state.ui, theme: t } })),

resetToDefaults: () => {
        const defaults: Product[] = DEFAULT_PRODUCTS.map(p => ({ ...p }))
        set({
          // Em DEV o mock serve de demo offline. Em producao o "padrao" do
          // catalogo e o BANCO: limpa e reidrata da API logo abaixo, em vez
          // de reintroduzir precos ficticios como se fossem vigentes.
          products: IS_DEV ? defaults : [],
          categories: DEFAULT_CATEGORIES_CONFIG,
          homepage: DEFAULT_HOMEPAGE,
          // Nao recria admins: o reset de conteudo da loja nao pode fabricar
          // credencial de administracao (S-05). A lista de usuarios volta do
          // banco logo abaixo.
          users: [],
          usersHydrated: false,
          media: [],
          finance: [],
          promotions: [],
          stockMovements: [],
          storeConfig: DEFAULT_STORE,
          auth: { user: null, isAdmin: false, loading: false },
          lastSync: Date.now()
        })
        clearLegacyAuthStorage()
        localStorage.removeItem('joias-products')
        broadcast('full:sync', { action: 'reset' })
        void get().hydrateCatalog()
        // A configuracao da loja (e a homepage) tambem vive no servidor: um
        // reset de conteudo nao pode deixar a vitrine com os valores padrao
        // enquanto o banco tem os reais.
        void get().hydrateStoreConfig()
        // A lista de usuarios tambem vive no banco (fonte de verdade).
        void get().hydrateUsers()
      }
    }),
    {
      name: 'joias-app',
      storage: createJSONStorage(() => localStorage),
      /**
       * O que vai para o disco.
       *
       * `auth` NAO e persistido. Antes, o `ProtectedRoute` reidratava a sessao
       * a partir de `localStorage` e, na primeira carga, a tela achava que o
       * usuario estava logado antes de qualquer consulta ao servidor. Como o
       * cookie HttpOnly nao e legivel por JS, a unica forma de a UI saber o
       * estado da sessao e perguntar: e o que `hydrateSession` faz no boot.
       *
       * `users` continua persistido porque `/admin/usuarios` e uma tela de
       * listagem legada. Como `User` nao tem mais `passwordHash`, o que vai
       * para o disco nao contem nenhum hash de senha.
       */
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
      /**
       * Fronteira de migracao v0 -> v1.
       *
       * `migrate` so roda quando a versao do payload difere da atual. O payload
       * legado foi gravado com `version: 0`, entao passa por aqui e tem o
       * `auth` antigo e os `users[].passwordHash` removidos.
       */
      version: PERSIST_VERSION,
      migrate: (persistedState) => sanitizePersistedState(persistedState),
      /**
       * Roda em TODA hidratacao, inclusive quando a versao ja bate. E aqui que
       * `auth` e fixado no estado em memoria e os segredos sao limpos de novo,
       * para que um payload editado a mao nao injete sessao nem hash.
       */
      merge: mergePersistedState,
onRehydrateStorage: () => (state, error) => {
        if (error) {
          // Corrompido ou de versao anterior: descarta em vez de tentar
          // adivinhar. Um estado malformado que restaura um `auth` antigo seria
          // exatamente o que a Fase B remove.
          try {
            localStorage.removeItem('joias-app')
          } catch {
            // Sem acesso ao storage: segue com o estado inicial.
          }
          return
        }
        if (!state) return
        if (state.products.length === 0 && IS_DEV) {
          // Bootstrap de desenvolvimento offline. Em producao o catalogo nasce
          // vazio ate o hydrateCatalog responder da API — jamais do mock.
          state.products = DEFAULT_PRODUCTS.map(p => ({ ...p }))
        }
        if (state.categories.length === 0) {
          state.categories = DEFAULT_CATEGORIES_CONFIG
        }
        if (!state.homepage.sections.length) {
          state.homepage = DEFAULT_HOMEPAGE
        }
        // Admins NAO sao recriados aqui. Este bloco e a origem de S-05: a cada
        // carga da pagina, se faltasse um admin na lista local, ele voltava
        // com a senha padrao. O administrador agora vive em `users` no banco.
        clearLegacyAuthStorage()
      }
    }
  )
)

const get = useAppStore.getState

