import { currentSession, jsonOk } from '../../../server/auth/guard.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/auth/session
 *
 * Como o frontend descobre se esta autenticado apos um F5.
 *
 * O padrao anterior era ler `joias-auth-user` do localStorage. Isso resolvia
 * o que o navegador tinha decidido lembrar, nao o que o servidor aceita. Se o
 * token fosse revogado em outro dispositivo, ou expirado, a UI continuaria
 * mostrando "logado" ate alguma acao falhar.
 *
 * Aqui a resposta vem de `sessions JOIN users`. Sem cookie valido, 401.
 *
 * Endpoint somente leitura: nao altera estado. Essa propriedade e o que
 * sustenta a decisao de CSRF documentada em `server/auth/csrf.ts` -- com
 * `SameSite=Lax`, o cookie nao acompanha POST cross-site, mas ACOMPANHA GET de
 * navegacao top-level. Se este endpoint mutasse algo, um `<img src>` de outra
 * origem bastaria para dispara-lo.
 */
export async function GET(request: Request): Promise<Response> {
  const auth = await currentSession(request)

  if (!auth) {
    return jsonOk({ authenticated: false, user: null })
  }

  return jsonOk({
    authenticated: true,
    user: auth.session.user,
    expiresAt: auth.session.session.expiresAt,
  })
}
