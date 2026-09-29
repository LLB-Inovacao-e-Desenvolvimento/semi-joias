import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '@/types'

interface FavoritesState {
  ids: string[]
  toggle: (product: Product) => void
  has: (productId: string) => boolean
  clear: () => void
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (product) =>
        set((state) => ({
          ids: state.ids.includes(product.id)
            ? state.ids.filter((id) => id !== product.id)
            : [...state.ids, product.id],
        })),
      has: (productId) => get().ids.includes(productId),
      clear: () => set({ ids: [] }),
    }),
    { name: 'joias-favorites' },
  ),
)