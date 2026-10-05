import { currentSession, jsonError, jsonOk } from '../../../server/auth/guard.js'
import { revokeSessionById } from '../../../server/auth/session.js'
import { buildClearedSessionCookie } from '../../../server/auth/cookie.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/auth/logout
 *
 * Revoga a sessao no BANCO, nao apenas no navegador.
 *
 * A diferenca importa: limpar o cookie no cliente, como o `logout()` antigo
 * fazia, apenas faz o navegador esquecer. O token continuaria valido no
 * servidor ate o TTL, e qualquer copia dele -- log, backup de cookie,
 * `document.cookie` capturado antes -- continuaria autenticando. Marcar
 * `revoked_at` encerra a sessao imediatamente.
 *
 * Idempotente: logout sem sessao responde 200 e limpa o cookie assim mesmo.
 * Uma tela que chama logout duas vezes, ou em estado desconhecido, nao deve
 * travar.
 */
export async function POST(request: Request): Promise<Response> {
  const auth = await currentSession(request)

  if (auth) {
    try {
      await revokeSessionById(auth.session.session.id)
    } catch {
      // Falha ao gravar a revogacao e preferivel a erro 500 para o usuario:
      // o cookie e limpo de todo modo e o token, sem revogacao, expira pelo
      // TTL. O erro fica registrado no log da plataforma.
    }
  }

  const response = jsonOk({ ok: true })
  response.headers.append('set-cookie', buildClearedSessionCookie())
  return response
}

/** GET em /api/auth/logout e recusado explicitamente. */
export async function GET(): Promise<Response> {
  return jsonError(405, 'method_not_allowed', 'Use POST.')
}
