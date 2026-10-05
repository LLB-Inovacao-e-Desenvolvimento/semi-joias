import { readSessionCookie } from './cookie.js'
import { resolveSession, touchSession, type ActiveSession } from './session.js'

/**
 * Guardas de autorizacao reutilizaveis.
 *
 * Este e o ponto onde a fronteira de trust boundary e aplicada. `ProtectedRoute`
 * no cliente continua existindo para UX (evitar piscar a tela de login), mas
 * nao e seguranca: quem realmente decide o papel de um request e o
 * `requireAdmin` abaixo, consultando `users.role` no banco.
 *
 * Cada guarda retorna `Response` ja pronta para `return` no handler, ou
 * `null` para seguir o fluxo. Esse formato evita o erro classico de esquecer o
 * `return` depois de um 401 e continuar executando o corpo do handler.
 */

export type GuardFailure = Response

export interface AuthContext {
  session: ActiveSession
  token: string
}

/**
 * Resposta de erro padronizada.
 *
 * `details` existe para erros de validacao de corpo (lista de campos). Nunca
 * use para stack trace, SQL ou nome de tabela: o corpo da resposta e lido por
 * qualquer pessoa.
 */
export function jsonError(
  status: number,
  code: string,
  message: string,
  details?: Array<{ path: string; message: string }>,
): Response {
  const payload: Record<string, unknown> = { error: { code, message } }
  if (details && details.length > 0) {
    ;(payload.error as Record<string, unknown>).details = details
  }

  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

export function jsonOk<T>(data: T, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

/**
 * Resolve a sessao do request, sem exigir que exista.
 *
 * `null` significa "sem sessao valida" -- cookie ausente, expirado, revogado ou
 * de usuario inativo. Os quatro casos sao indistinguiveis para o cliente de
 * proposito: informar "expirada" vs "revogada" ajuda quem ataca a adivinhar.
 */
export async function currentSession(request: Request): Promise<AuthContext | null> {
  const token = readSessionCookie(request)
  const resolved = await resolveSession(token)
  if (!resolved) return null
  touchSession(resolved.session.id)
  return { session: resolved, token: token! }
}

/**
 * Exige sessao valida. Retorna 401 quando nao ha.
 */
export async function requireSession(request: Request): Promise<AuthContext | GuardFailure> {
  const auth = await currentSession(request)
  if (auth) return auth
  return jsonError(401, 'unauthenticated', 'Sessao invalida ou expirada. Faca login novamente.')
}

/**
 * Exige sessao valida COM `role = 'admin'` no banco.
 *
 * Este e o unico lugar do sistema onde "e administrador" e decidido. Nem
 * `isAdmin: true` no corpo, nem `role` no localStorage, nem um header
 * customizado entram na conta: o papel vem de `users.role`, lido na mesma
 * consulta que validou o token.
 *
 * 401 e 403 sao separados porque tem causas distintas: 401 = nao sei quem voce
 * e; 403 = sei quem voce e, mas nao pode. O handler decide qual aplicar.
 */
export async function requireAdmin(request: Request): Promise<AuthContext | GuardFailure> {
  const auth = await requireSession(request)
  if (auth instanceof Response) return auth

  if (auth.session.user.role !== 'admin') {
    return jsonError(403, 'forbidden', 'Acesso restrito a administradores.')
  }

  return auth
}

/** `true` quando o valor de um guarda e uma `Response` de erro. */
export function isGuardFailure(value: unknown): value is Response {
  return value instanceof Response
}

/**
 * Endereco IP do cliente, para `sessions.ip`.
 *
 * Em Vercel, `x-forwarded-for` e a unica fonte confiavel. Deliberadamente
 * NAO e usado para decisao de autorizacao: um cliente pode mandar esse header
 * com o valor que quiser, e um proxy intermediario pode prepender entradas
 * falsas. Fica registrado como metadado.
 */
export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get('x-forwarded-for')
  if (!forwarded) return null
  const first = forwarded.split(',')[0]?.trim()
  return first ? first.slice(0, 64) : null
}

export function clientUserAgent(request: Request): string | null {
  return request.headers.get('user-agent')
}
