import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../../db/index.js'
import { users } from '../../../src/db/schema.js'
import { readJson, parseBody, badRequest } from '../../auth/body.js'
import { requireAdmin, isGuardFailure, jsonOk, jsonError } from '../../auth/guard.js'
import { broadcast } from '../../lib/sync-server.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * CRUD de usuarios da area admin.
 *
 * POR QUE EXISTE
 * --------------
 * A aba "Usuarios" do painel lia `useAppStore().users`, um array que nascia
 * vazio e que NENHUM endpoint populava. O unico populate historico era o
 * `localStorage` (que, em producao, esta vazio). Resultado: a tela mostrava
 * "Nenhum usuario encontrado" mesmo com clientes cadastrados no banco.
 *
 * Este endpoint torna o BANCO a fonte de verdade da listagem: o cliente
 * hidrata a lista por aqui e toda alteracao (ativar/desativar, mudanca de
 * perfil, exclusao) e gravada antes de aparecer na tela.
 *
 * SEGURANCA
 * ---------
 * - `requireAdmin` em TODOS os metodos: quem lista/edita usuarios precisa ter
 *   `role = 'admin'` no banco (401 sem sessao, 403 para cliente comum).
 * - `passwordHash` NUNCA sai do servidor: a selecao e explicita, campo a
 *   campo, e o mesmo vale no corpo das respostas.
 * - Um admin nao pode desativar, rebaixar nem excluir a propria conta: isso
 *   encerraria o acesso ao painel sem ninguem mais poder reverter.
 *
 * Contrato:
 *   GET    /api/admin/users        -> { data: UserPublic[] }
 *   PUT    /api/admin/users        -> corpo { id, name?, role?, active? }
 *                                    -> { data: UserPublic }
 *   DELETE /api/admin/users?id=... -> { data: { id } }
 */

const updateUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, 'Nome muito curto').max(120).optional(),
  role: z.enum(['user', 'admin']).optional(),
  active: z.boolean().optional(),
})

/** Campos expostos ao painel. `passwordHash` fica fora, por construcao. */
const publicUserColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  role: users.role,
  active: users.active,
  createdAt: users.createdAt,
  lastLoginAt: users.lastLoginAt,
}

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdmin(request)
  if (isGuardFailure(auth)) return auth

  try {
    const db = getDb()
    const rows = await db
      .select(publicUserColumns)
      .from(users)
      .orderBy(asc(users.createdAt))

    return jsonOk({ data: rows })
  } catch (err) {
    console.error('[GET /api/admin/users]', err)
    return jsonError(500, 'list_failed', 'Falha ao listar usuarios.')
  }
}

export async function PUT(request: Request): Promise<Response> {
  const auth = await requireAdmin(request)
  if (isGuardFailure(auth)) return auth

  const body = await readJson(request)
  if (!body) return badRequest('Corpo invalido.')

  const parsed = parseBody(body, updateUserSchema)
  if (!parsed.ok) return parsed.response

  const { id, ...changes } = parsed.data

  // Trava de auto-alteracao: o admin logado nao pode perder o proprio acesso.
  const isSelf = id === auth.session.user.id
  if (isSelf && (changes.active === false || changes.role === 'user')) {
    return jsonError(
      400,
      'self_lockout',
      'Voce nao pode desativar nem rebaixar a propria conta de administrador.',
    )
  }

  const db = getDb()
  try {
    const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() }
    if (changes.name !== undefined) updates.name = changes.name
    if (changes.role !== undefined) updates.role = changes.role
    if (changes.active !== undefined) updates.active = changes.active

    const rows = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning(publicUserColumns)

    const row = rows[0]
    // 404 explicito: "200 sem alterar nada" foi o que fazia o painel
    // confirmar alteracoes que nunca chegaram ao banco.
    if (!row) return jsonError(404, 'user_not_found', 'Usuario nao encontrado.')

    broadcast('users:changed', { action: 'update', user: row })
    return jsonOk({ data: row })
  } catch (err) {
    console.error('[PUT /api/admin/users]', err)
    return jsonError(500, 'update_failed', 'Falha ao atualizar usuario.')
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const auth = await requireAdmin(request)
  if (isGuardFailure(auth)) return auth

  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return badRequest('ID invalido.')

  if (id === auth.session.user.id) {
    return jsonError(400, 'self_lockout', 'Voce nao pode excluir a propria conta.')
  }

  const db = getDb()
  try {
    // `sessions.user_id` tem `on delete cascade`: as sessoes do usuario
    // excluido morrem junto, e o token nao sobrevive a conta.
    const rows = await db.delete(users).where(eq(users.id, id)).returning({ id: users.id })
    if (rows.length === 0) return jsonError(404, 'user_not_found', 'Usuario nao encontrado.')

    broadcast('users:changed', { action: 'delete', userId: id })
    return jsonOk({ data: { id } })
  } catch (err) {
    console.error('[DELETE /api/admin/users]', err)
    return jsonError(500, 'delete_failed', 'Falha ao excluir usuario.')
  }
}
