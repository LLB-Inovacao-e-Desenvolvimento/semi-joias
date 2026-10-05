import { requireAdmin, isGuardFailure, jsonOk, jsonError } from '../../../server/auth/guard.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/admin/session
 *
 * Primeiro endpoint cuja autorizacao e EXCLUSIVAMENTE server-side.
 *
 * Este endpoint existe para ser a prova de que a fronteira funciona. Ele nao
 * le `userId`, `role` nem `isAdmin` de lugar nenhum do cliente: o unico
 * insumo e o cookie HttpOnly, e a resposta vem de `users.role` no banco.
 *
 * Testes correspondentes:
 * - sem cookie                -> 401
 * - cookie de token aleatorio -> 401
 * - sessao expirada           -> 401
 * - sessao revogada           -> 401
 * - sessao de usuario comum   -> 403
 * - `role: 'admin'` no corpo   -> 403 (o corpo nem e lido)
 *
 * `POST`, `PUT`, `PATCH` e `DELETE` sao recusados. Este endpoint nao altera
 * nada, e por isso nenhum metodo mutavel existe aqui: e o que mantem valida a
 * politica de CSRF baseada em SameSite. Ver `server/auth/csrf.ts`.
 */
export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdmin(request)
  if (isGuardFailure(auth)) return auth

  return jsonOk({
    authorized: true,
    user: auth.session.user,
    session: {
      id: auth.session.session.id,
      expiresAt: auth.session.session.expiresAt,
      createdAt: auth.session.session.createdAt,
    },
  })
}

/**
 * Rejeita metodos mutaveis com 405 explicito.
 *
 * Mesmo que um handler mutavel fosse adicionado aqui no futuro por engano,
 * este registro garante que a superficie atual e so de leitura.
 */
export async function POST(): Promise<Response> {
  return jsonError(405, 'method_not_allowed', 'Este endpoint e somente leitura.')
}

export async function PUT(): Promise<Response> {
  return jsonError(405, 'method_not_allowed', 'Este endpoint e somente leitura.')
}

export async function PATCH(): Promise<Response> {
  return jsonError(405, 'method_not_allowed', 'Este endpoint e somente leitura.')
}

export async function DELETE(): Promise<Response> {
  return jsonError(405, 'method_not_allowed', 'Este endpoint e somente leitura.')
}
