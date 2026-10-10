'use client'

import { useEffect } from 'react'
import { useSync } from '@/hooks/useSync'
import { useAppStore } from '@/stores/app'

export function SyncProvider({ children }: { children: React.ReactNode }) {
  useSync()
  const hydrateCatalog = useAppStore((s) => s.hydrateCatalog)

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void hydrateCatalog()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [hydrateCatalog])

  return <>{children}</>
}