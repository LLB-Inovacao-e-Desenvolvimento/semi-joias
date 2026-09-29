import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '@/types'
import { PRODUCTS as DEFAULT_PRODUCTS } from '@/data/products'

const ADMIN_CREDENTIALS_KEY = 'joias-admin-credentials'
const ADMIN_SESSION_KEY = 'joias-admin-session'

export interface AdminProduct extends Product {
  isCustom: boolean
}

interface AdminCredentials {
  email: string
  passwordHash: string
}

interface AdminState {
  isAuthenticated: boolean
  products: AdminProduct[]
  login: (email: string, password: string) => boolean
  logout: () => void
  setCredentials: (email: string, newPassword: string) => void
  setPassword: (newPassword: string) => void
  checkSession: () => boolean
  addProduct: (product: Omit<AdminProduct, 'id' | 'isCustom'>) => AdminProduct
  updateProduct: (id: string, updates: Partial<AdminProduct>) => void
  deleteProduct: (id: string) => void
  getProducts: () => AdminProduct[]
  resetToDefaults: () => void
}

const DEFAULT_CREDENTIALS: AdminCredentials = {
  email: 'admin@gmail.com',
  passwordHash: hashPassword('123admin')
}

function hashPassword(password: string): string {
  let hash = 0
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return hash.toString(36)
}

function generateId(): string {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

export function nowStr(): string {
  return Date.now().toString()
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      products: [],

      login: (email, password) => {
        const stored = localStorage.getItem(ADMIN_CREDENTIALS_KEY)
        const credentials: AdminCredentials = stored ? JSON.parse(stored) : DEFAULT_CREDENTIALS
        const inputHash = hashPassword(password)
        
        const valid = email === credentials.email && inputHash === credentials.passwordHash
        if (valid) {
          const sessionToken = hashPassword(email + password + Date.now().toString())
          localStorage.setItem(ADMIN_SESSION_KEY, sessionToken)
          set({ isAuthenticated: true })
          return true
        }
        return false
      },

      logout: () => {
        localStorage.removeItem(ADMIN_SESSION_KEY)
        set({ isAuthenticated: false })
      },

      setCredentials: (email, newPassword) => {
        const hash = hashPassword(newPassword)
        const credentials: AdminCredentials = { email, passwordHash: hash }
        localStorage.setItem(ADMIN_CREDENTIALS_KEY, JSON.stringify(credentials))
      },

      setPassword: (newPassword) => {
        const hash = hashPassword(newPassword)
        const credentials: AdminCredentials = { email: DEFAULT_CREDENTIALS.email, passwordHash: hash }
        localStorage.setItem(ADMIN_CREDENTIALS_KEY, JSON.stringify(credentials))
      },

      checkSession: () => {
        const session = localStorage.getItem(ADMIN_SESSION_KEY)
        const stored = localStorage.getItem(ADMIN_CREDENTIALS_KEY)
        if (!stored) {
          localStorage.setItem(ADMIN_CREDENTIALS_KEY, JSON.stringify(DEFAULT_CREDENTIALS))
        }
        if (session && stored) {
          set({ isAuthenticated: true })
          return true
        }
        set({ isAuthenticated: false })
        return false
      },

      addProduct: (productData) => {
        const newProduct: AdminProduct = {
          ...productData,
          id: generateId(),
          isCustom: true,
          createdAt: nowStr(),
          updatedAt: nowStr(),
        }
        set((state) => ({ products: [...state.products, newProduct] }))
        return newProduct
      },

      updateProduct: (id, updates) => {
        set((state) => ({
          products: state.products.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: nowStr() } : p
          ),
        }))
      },

      deleteProduct: (id) => {
        set((state) => ({
          products: state.products.filter((p) => p.id !== id),
        }))
      },

      getProducts: () => {
        return get().products
      },

      resetToDefaults: () => {
        const defaults: AdminProduct[] = DEFAULT_PRODUCTS.map((p) => ({
          ...p,
          isCustom: false,
        }))
        set({ products: defaults })
        localStorage.removeItem('joias-products')
      },
    }),
    {
      name: 'joias-admin',
      partialize: (state) => ({ products: state.products }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        if (state.products.length === 0) {
          const saved = localStorage.getItem('joias-products')
          if (saved) {
            try {
              state.products = JSON.parse(saved)
            } catch {
              state.products = DEFAULT_PRODUCTS.map((p) => ({ ...p, isCustom: false }))
            }
          } else {
            state.products = DEFAULT_PRODUCTS.map((p) => ({ ...p, isCustom: false }))
          }
        }
        state.checkSession()
      },
    }
  )
)

export { DEFAULT_CREDENTIALS, hashPassword }