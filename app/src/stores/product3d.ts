import { create } from 'zustand'
import type { Product } from '@/types'

interface Product3DState {
  product: Product | null
  open: (product: Product) => void
  close: () => void
}

export const useProduct3DStore = create<Product3DState>((set) => ({
  product: null,
  open: (product) => set({ product }),
  close: () => set({ product: null }),
}))