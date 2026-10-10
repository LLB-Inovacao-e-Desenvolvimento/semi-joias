import { subscribe } from '../../server/lib/sync-server.js'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

export async function GET(request: Request): Promise<Response> {
  const encoder = new TextEncoder()
  let closed = false

  const stream = new ReadableStream({
    start(controller) {
      const initMsg = encoder.encode(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`)
      controller.enqueue(initMsg)

      const eventTypes = [
        'products:changed',
        'categories:changed',
        'homepage:changed',
        'settings:changed',
        'promotions:changed',
        'users:changed',
        'media:changed',
        'finance:changed',
        'full:sync',
      ] as const

      const unsubscribers = eventTypes.map((type) =>
        subscribe(type, (payload: unknown) => {
          if (closed) return
          const msg = encoder.encode(`data: ${JSON.stringify({ type, payload, ts: Date.now() })}\n\n`)
          controller.enqueue(msg)
        })
      )

      const heartbeat = setInterval(() => {
        if (closed) {
          clearInterval(heartbeat)
          return
        }
        const heartbeatMsg = encoder.encode(`: heartbeat\n\n`)
        controller.enqueue(heartbeatMsg)
      }, 15_000)

      request.signal.addEventListener('abort', () => {
        closed = true
        clearInterval(heartbeat)
        unsubscribers.forEach((unsub) => unsub())
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}