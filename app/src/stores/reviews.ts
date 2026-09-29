import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Review {
  id: string
  name: string
  rating: number
  comment: string
  date: string
}

interface ReviewsState {
  reviews: Record<string, Review[]>
  add: (productId: string, review: Omit<Review, 'id' | 'date'>) => void
  getFor: (productId: string) => Review[]
  averageFor: (productId: string) => { avg: number; count: number }
}

export const useReviewsStore = create<ReviewsState>()(
  persist(
    (set, get) => ({
      reviews: {},
      add: (productId, { name, rating, comment }) =>
        set((state) => ({
          reviews: {
            ...state.reviews,
            [productId]: [
              ...(state.reviews[productId] ?? []),
              {
                id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
                  ? crypto.randomUUID()
                  : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                name,
                rating,
                comment,
                date: new Date().toISOString(),
              },
            ],
          },
        })),
      getFor: (productId) => get().reviews[productId] ?? [],
      averageFor: (productId) => {
        const list = get().reviews[productId] ?? []
        if (list.length === 0) return { avg: 0, count: 0 }
        const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length
        return { avg, count: list.length }
      },
    }),
    { name: 'joias-reviews' },
  ),
)
