import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface RecentState {
  ids: string[]
  track: (productId: string) => void
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set, get) => ({
      ids: [],
      track: (productId) =>
        set({
          ids: [productId, ...get().ids.filter((id) => id !== productId)].slice(0, 8),
        }),
    }),
    { name: 'joias-recent-products' },
  ),
)