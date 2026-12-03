import type { ProductRepository, AuthRepository, CategoryRepository, StoreConfigRepository } from '../types'
import type { Product, StoreConfig, CategoryInfo } from '@/types'

// ————— Session —————
const SESSION_STORAGE_KEY = 'joias-user-session'

function setSessionUser(u: { id: string; name: string; email: string; role: 'user' | 'admin' }): void {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(u))
}

function clearSessionStorage(): void {
  sessionStorage.removeItem(SESSION_STORAGE_KEY)
}

function log(): void {}

// ————— http helper —————
function extractData<T>(json: unknown): T {
  return json as T
}

async function http<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init)
  if (!res.ok) {
    const body = (await res.json().catch(() => {})) as { error?: string }
    throw new Error(body.error ?? `HTTP ${res.status}`)
  }
  if (res.status === 204) return {} as T
  return extractData<T>(await res.json())
}

// ————— Repository impl —————
export function createApiProductRepository(): ProductRepository {
  return {
    async getProducts(): Promise<Product[]> {
      const res = await http<{ data: Product[] }>('/api/products')
      return res.data as Product[]
    },
    async getProductById(id: string): Promise<Product[]> {
      const res = await http<{ data: Product[] }>(`/api/products/${encodeURIComponent(id)}`)
      return res.data as Product[]
    },
    async getProductBySlug(slug: string): Promise<Product[]> {
      const res = await http<{ data: Product[] }>(`/api/products/slug/${encodeURIComponent(slug)}`)
      return res.data as Product[]
    },
    async createProduct(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
      const res = await http<{ data: Product }>('/api/products', {
        method: 'POST', body: JSON.stringify(data), headers: { 'content-type': 'application/json' },
      })
      return res.data as Product
    },
    async updateProduct(id: string, data: Partial<Product>): Promise<Product> {
      const res = await http<{ data: Product }>(`/api/products/${encodeURIComponent(id)}`, {
        method: 'PUT', body: JSON.stringify(data), headers: { 'content-type': 'application/json' },
      })
      return res.data as Product
    },
    async deleteProduct(id: string): Promise<void> {
      await http(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
    },
  }
}

// ————— Auth —————
async function loginViaAPI(email: string, password: string): Promise<{ data: { user: AppUser; token: string } }> {
  const res = await http<{ data: { user: AppUser; token: string } }>('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    credentials: 'include',
  })
  setSessionUser(res.data.user)
  return res
}

export function createApiAuthRepository(): AuthRepository {
  return {
    async login(email: string, password: string) {
      return loginViaAPI(email, password)
    },
    async logout(): Promise<void> {
      await http('/api/auth/logout', { method: 'POST', credentials: 'include' })
      clearSessionStorage()
    },
    async getCurrentUser(): Promise<AppUser | null> {
      const res = await http<{ data: AppUser | null }>('/api/auth/me', { credentials: 'include' })
      return res.data
    },
  }
}

// ————— Types for auth user —————
interface AppUser {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
}

// ————— Categories —————
export function createApiCategoryRepository(): CategoryRepository {
  return {
    async getCategories(): Promise<CategoryInfo[]> {
      const res = await http<{ data: CategoryInfo[] }>('/api/categories')
      return res.data
    },
  }
}

// ————— StoreConfig —————
export function createApiStoreConfigRepository(): StoreConfigRepository {
  return {
    async getStoreConfig(): Promise<StoreConfig> {
      const res = await http<{ data: StoreConfig }>('/api/store-config')
      return res.data as StoreConfig
    },
  }
}

const FALLBACK_CATEGORIES: CategoryInfo[] = [
  { id: 'joias', name: 'Joias', description: 'Linha joalharia', image: '/logo.jpeg' },
  { id: 'semi-joias', name: 'Semi-Joias', description: 'Semi-joias', image: '/logo.jpeg' },
  { id: 'perfumes', name: 'Perfumes', description: 'Perfumes', image: '/logo.jpeg' },
]

// ————— Local stubs —————
export function createLocalProductRepository(): ProductRepository {
  return {
    async getProducts(): Promise<Product[]> { throw new Error('local no-op (use API)') },
    async getProductById(id: string): Promise<Product[]> { throw new Error('local no-op (use API)') },
    async getProductBySlug(slug: string): Promise<Product[]> { throw new Error('local no-op (use API)') },
    async createProduct(): Promise<Product> { throw new Error('local no-op (use API)') },
    async updateProduct(): Promise<Product> { throw new Error('local no-op (use API)') },
    async deleteProduct(): Promise<void> { throw new Error('local no-op (use API)') },
  }
}

export function createLocalAuthRepository(): AuthRepository {
  return {
    async login(_email: string, _password: string) { return null },
    async logout() {},
    async getCurrentUser() { return null },
  }
}

export function createLocalCategoryRepository(): CategoryRepository {
  return { async getCategories(): Promise<CategoryInfo[]> { return FALLBACK_CATEGORIES } }
}

export function createLocalStoreConfigRepository(): StoreConfigRepository {
  return { async getStoreConfig(): Promise<StoreConfig> { return {} as StoreConfig } }
}

// ————— Factory —————
export function getProductRepository(): ProductRepository { return createApiProductRepository() }
export function getAuthRepository(): AuthRepository { return createApiAuthRepository() }
export function getCategoryRepository(): CategoryRepository { return createApiCategoryRepository() }
export function getStoreConfigRepository(): StoreConfigRepository { return createApiStoreConfigRepository() }
