import { subscribe } from '../../lib/sync-server.js'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

/**
 * GET /api/sync/stream
 *
 * SSE de sincronizacao entre abas/dispositivos. Mantem a conexao aberta e
 * envia um heartbeat a cada 15s.
 *
 * Robustez: o cliente pode desconectar a qualquer momento. Quando isso
 * acontece, o ReadableStream pode ser cancelado (ou `request.signal` abortado),
 * e QUALQUER `enqueue` posterior lanca "Controller is already closed". Sem o
 * cleanup centralizado abaixo, um unico disconnect derrubava o processo do
 * servidor local. `cancel()` e `abort` chamam `cleanup()`; o heartbeat tambem
 * se protege com try/catch.
 */
export async function GET(request: Request): Promise<Response> {
  const encoder = new TextEncoder()
  let closed = false
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let unsubscribers: Array<() => void> = []

  const cleanup = () => {
    if (closed) return
    closed = true
    if (heartbeat !== undefined) clearInterval(heartbeat)
    unsubscribers.forEach((unsub) => unsub())
    unsubscribers = []
  }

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

      unsubscribers = eventTypes.map((type) =>
        subscribe(type, (payload: unknown) => {
          if (closed) return
          const msg = encoder.encode(`data: ${JSON.stringify({ type, payload, ts: Date.now() })}\n\n`)
          try {
            controller.enqueue(msg)
          } catch {
            cleanup()
          }
        })
      )

      heartbeat = setInterval(() => {
        if (closed) {
          cleanup()
          return
        }
        try {
          controller.enqueue(encoder.encode(`: heartbeat\n\n`))
        } catch {
          cleanup()
        }
      }, 15_000)

      request.signal.addEventListener('abort', () => {
        cleanup()
        try {
          controller.close()
        } catch {
          // Ja fechado pelo cancel() do stream.
        }
      })
    },
    cancel() {
      cleanup()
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
