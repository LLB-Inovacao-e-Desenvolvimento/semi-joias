const SYNC_CHANNEL_NAME = 'joias-sync'
const STORAGE_KEY_PREFIX = 'joias-'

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

interface SyncMessage<T = unknown> {
  type: SyncMessageType
  payload: T
  ts: number
  sourceTabId: string
}

const tabId = Math.random().toString(36).substring(2, 10)
let channel: BroadcastChannel | null = null
const listeners = new Map<SyncMessageType, Set<(payload: any) => void>>()
let isInitialized = false

function getChannel(): BroadcastChannel {
  if (!channel) {
    channel = new BroadcastChannel(SYNC_CHANNEL_NAME)
    // Em Node (testes), a BroadcastChannel seguraria o event loop aberto.
    // No browser `unref` nao existe e a chamada e um no-op.
    ;(channel as unknown as { unref?: () => void }).unref?.()
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      const msg = event.data
      if (msg.sourceTabId === tabId) return
      const typeListeners = listeners.get(msg.type)
      if (typeListeners) {
        typeListeners.forEach(cb => cb(msg.payload))
      }
    }
  }
  return channel
}

export function initSync() {
  if (isInitialized) return
  isInitialized = true
  getChannel()
  
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith(STORAGE_KEY_PREFIX)) return
    if (e.storageArea !== localStorage) return
    const type = e.key.replace(STORAGE_KEY_PREFIX, '') as SyncMessageType
    const typeListeners = listeners.get(type)
    if (typeListeners && e.newValue) {
      try {
        const payload = JSON.parse(e.newValue)
        typeListeners.forEach(cb => cb(payload))
      } catch {}
    }
  })
}

export function broadcast<T>(type: SyncMessageType, payload: T) {
  initSync()
  const msg: SyncMessage<T> = {
    type,
    payload,
    ts: Date.now(),
    sourceTabId: tabId
  }
  getChannel().postMessage(msg)
  localStorage.setItem(`${STORAGE_KEY_PREFIX}${type}`, JSON.stringify(payload))
}

export function subscribe<T>(type: SyncMessageType, callback: (payload: T) => void) {
  initSync()
  if (!listeners.has(type)) {
    listeners.set(type, new Set())
  }
  listeners.get(type)!.add(callback)
  return () => {
    listeners.get(type)?.delete(callback)
  }
}

export function unsubscribe(type: SyncMessageType, callback: (payload: unknown) => void) {
  listeners.get(type)?.delete(callback)
}

export function requestFullSync() {
  broadcast('full:sync', { tabId, ts: Date.now() })
}

export { tabId as currentTabId }