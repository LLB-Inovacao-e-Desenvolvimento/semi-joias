// Server-side sync message types
export type SyncMessageType = 
  | 'products:changed'
  | 'categories:changed'
  | 'homepage:changed'
  | 'users:changed'
  | 'finance:changed'
  | 'media:changed'
  | 'settings:changed'
  | 'full:sync'
  | 'promotions:changed'

// In-memory subscriber registry for SSE connections
const subscribers = new Map<string, Set<(payload: any) => void>>()
let isInitialized = false
let serverTabId = Math.random().toString(36).substring(2, 10)

function initSync() {
  if (isInitialized) return
  isInitialized = true
}

export function broadcast<T>(type: string, payload: T) {
  initSync()
  
  // Broadcast to local subscribers
  const typeListeners = subscribers.get(type)
  if (typeListeners) {
    typeListeners.forEach(cb => cb(payload))
  }
  
  // Also write to localStorage for cross-tab sync (if available)
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(`joias-${type}`, JSON.stringify(payload))
  }
}

export function subscribe<T>(type: string, callback: (payload: T) => void) {
  if (!subscribers.has(type)) {
    subscribers.set(type, new Set())
  }
  subscribers.get(type)!.add(callback)
  return () => {
    subscribers.get(type)?.delete(callback)
  }
}

export function unsubscribe(type: string, callback: (payload: unknown) => void) {
  subscribers.get(type)?.delete(callback)
}

export function requestFullSync() {
  broadcast('full:sync', { tabId: serverTabId, ts: Date.now() })
}

export { serverTabId as currentTabId }