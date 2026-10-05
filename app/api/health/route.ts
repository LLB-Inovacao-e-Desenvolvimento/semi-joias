import { checkHealth } from '../../server/db/health.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/health
 *
 * Prova de execucao da Vercel Function. Uma pasta vazia em `api/` nao e
 * backend; esta rota e.
 *
 * `200` somente quando o banco responde e o schema da FASE A esta aplicado.
 * `503` caso contrario, com o motivo distinguido no corpo.
 */
export async function GET(): Promise<Response> {
  const report = await checkHealth()
  const status = report.status === 'ok' ? 200 : 503

  return new Response(JSON.stringify(report, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}
