import type { Product, StoreConfig, CategoryInfo } from '@/types'

export type ProductRepository = {
  getProducts(): Promise<Product[]>
  getProductById(id: string): Promise<Product[]>
  getProductBySlug(slug: string): Promise<Product[]>
  createProduct(data: Omit<Product,'id' | 'createdAt' | 'updatedAt'>): Promise<Product>
  updateProduct(id: string, data: Partial<Product>): Promise<Product>
  deleteProduct(id: string): Promise<void>
}

export type AuthRepository = {
  login(email: string, password: string): Promise<{ data: { user: { id: string; name: string; email: string; role: 'user' | 'admin' }, token: string } } | null>
  logout(): Promise<void>
  getCurrentUser(): Promise<{ id: string; name: string; email: string; role: 'user' | 'admin' } | null>
}

export type CategoryRepository = { getCategories(): Promise<CategoryInfo[]> }

export type StoreConfigRepository = { getStoreConfig(): Promise<StoreConfig> }
