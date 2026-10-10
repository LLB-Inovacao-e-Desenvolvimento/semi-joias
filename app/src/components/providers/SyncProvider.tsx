'use client'

import { useEffect } from 'react'
import { useSync } from '@/hooks/useSync'
import { useAppStore } from '@/stores/app'
import { subscribe } from '@/lib/sync'

export function SyncProvider({ children }: { children: React.ReactNode }) {
  useSync()
  const hydrateCatalog = useAppStore((s) => s.hydrateCatalog)

  useEffect(() => {
    // 1. Hydrate on mount
    void hydrateCatalog()

    // 2. Hydrate when tab gains focus
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void hydrateCatalog()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // 3. Hydrate when ANY tab broadcasts products/categories changes
    const unsubProducts = subscribe('products:changed', () => {
      void hydrateCatalog()
    })
    const unsubCategories = subscribe('categories:changed', () => {
      void hydrateCatalog()
    })

    // 4. Periodic fallback (every 30s) for edge cases
    const interval = setInterval(() => {
      if (!document.hidden) void hydrateCatalog()
    }, 30_000)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      unsubProducts()
      unsubCategories()
      clearInterval(interval)
    }
  }, [hydrateCatalog])

  return <>{children}</>
}