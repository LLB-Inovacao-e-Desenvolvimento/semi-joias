'use client'

import { useEffect, useRef } from 'react'
import { useSync } from '@/hooks/useSync'
import { useAppStore } from '@/stores/app'
import { subscribe } from '@/lib/sync'

export function SyncProvider({ children }: { children: React.ReactNode }) {
  useSync()
  const hydrateCatalog = useAppStore((s) => s.hydrateCatalog)
  const hydrateStoreConfig = useAppStore((s) => s.hydrateStoreConfig)
  const hydrateUsers = useAppStore((s) => s.hydrateUsers)
  const eventSourceRef = useRef<EventSource | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const MAX_RECONNECT_ATTEMPTS = 10
  const RECONNECT_BASE_DELAY = 1000

  const connectSSE = () => {
    if (eventSourceRef.current) return
    
    try {
      const es = new EventSource('/api/sync/stream', { withCredentials: true })
      eventSourceRef.current = es

      es.onopen = () => {
        reconnectAttemptsRef.current = 0
        console.log('[SyncProvider] SSE connected')
      }

      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'connected') return
          if (data.type === 'heartbeat' || event.data.startsWith(':')) return
          
          // Trigger catalog hydration on any relevant change
          if (data.type && (
            data.type === 'products:changed' ||
            data.type === 'categories:changed' ||
            data.type === 'settings:changed' ||
            data.type === 'promotions:changed' ||
            data.type === 'full:sync'
          )) {
            // Settings inclui `homepage`; sem reidratar, um visitante ja na
            // pagina nao veria hero/banners novos ate recarregar.
            if (data.type === 'settings:changed' || data.type === 'full:sync') {
              void hydrateStoreConfig()
            }
            void hydrateCatalog()
          }

          // A lista de usuarios da area admin e reidratada quando outro
          // dispositivo altera um usuario. So faz sentido no painel: fora
          // dele a API responde 403 e nao ha lista para atualizar.
          if (data.type === 'users:changed' && useAppStore.getState().auth.isAdmin) {
            void hydrateUsers()
          }
        } catch {
          // Ignore parse errors
        }
      }

      es.onerror = () => {
        es.close()
        eventSourceRef.current = null
        scheduleReconnect()
      }
    } catch {
      scheduleReconnect()
    }
  }

  const scheduleReconnect = () => {
    if (reconnectTimeoutRef.current) return
    const delay = Math.min(RECONNECT_BASE_DELAY * Math.pow(2, reconnectAttemptsRef.current), 30_000)
    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectTimeoutRef.current = null
      reconnectAttemptsRef.current++
      if (reconnectAttemptsRef.current <= 10) {
        connectSSE()
      }
    }, delay)
  }

  useEffect(() => {
    // 1. Hydrate on mount
    void hydrateCatalog()

    // 2. Connect SSE for real-time updates
    connectSSE()

    // 2. Hydrate when tab gains focus (fallback)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void hydrateCatalog()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // 3. Subscribe to local BroadcastChannel/localStorage events (fallback for same-tab)
    const unsubProducts = subscribe('products:changed', () => {
      void hydrateCatalog()
    })
    const unsubCategories = subscribe('categories:changed', () => {
      void hydrateCatalog()
    })
    const unsubSettings = subscribe('settings:changed', () => {
      void hydrateCatalog()
    })
    const unsubPromotions = subscribe('promotions:changed', () => {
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
      unsubSettings()
      unsubPromotions()
      clearInterval(interval)
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
    }
  }, [hydrateCatalog, hydrateStoreConfig])

  return <>{children}</>
}