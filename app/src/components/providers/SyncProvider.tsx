'use client'

import { useEffect } from 'react'
import { useSync } from '@/hooks/useSync'

export function SyncProvider({ children }: { children: React.ReactNode }) {
  useSync()

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        import('@/lib/sync').then(({ requestFullSync }) => {
          requestFullSync()
        })
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  return <>{children}</>
}