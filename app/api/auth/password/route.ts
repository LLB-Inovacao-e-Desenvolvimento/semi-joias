import { eq } from 'drizzle-orm'
import { getDb } from '../../../server/db/index.js'
import { users } from '../../../src/db/schema.js'
import { hashPassword, verifyPassword, validatePasswordPolicy } from '../../../server/auth/password.js'
import { revokeOtherSessionsForUser, revokeSessionById } from '../../../server/auth/session.js'
import {
  requireSession,
  isGuardFailure,
  jsonError,
  jsonOk,
} from '../../../server/auth/guard.js'
import { readJson, parseBody, changePasswordSchema, badRequest } from '../../../server/auth/body.js'
import { createSession } from '../../../server/auth/session.js'
import { buildSessionCookie } from '../../../server/auth/cookie.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/auth/password
 *
 * Correcao de F-01.
 *
 * O fluxo antigo (`AdminSettingsPage` + `updateUser`) gravava o hash novo em
 * `localStorage`, sob a chave `joias-admin-credentials`, e exibia "senha
 * alterada". O login, porem, continuava lendo o hash hardcoded do bundle ou o
 * `VITE_ADMIN_PASSWORD_HASH`. A alteracao nao afetava a senha que o login
 * realmente aceitava: o usuario trocava a senha e a conta continuava com a
 * antiga.
 *
 * Aqui a troca so retorna sucesso depois do `UPDATE` no banco.
 *
 * Politica de revogacao adotada: a sessao que executou a troca e mantida, as
 * demais do mesmo usuario sao revogadas. O dispositivo que acabou de trocar a
 * senha nao e expulso -- quem roubou a senha antiga nao tem o cookie novo. E
 * o token antigo do MESMO dispositivo e revogado assim mesmo, com um novo
 * token emitido, para que um token capturado antes da troca deixe de valer.
 */
export async function POST(request: Request): Promise<Response> {
  const auth = await requireSession(request)
  if (isGuardFailure(auth)) return auth

  const body = await readJson(request)
  if (body === null) return badRequest('Corpo da requisicao invalido.')

  const parsed = parseBody(body, changePasswordSchema)
  if (!parsed.ok) return parsed.response

  const { currentPassword, newPassword } = parsed.data

  const policyError = validatePasswordPolicy(newPassword)
  if (policyError) return jsonError(400, 'weak_password', policyError)

  const db = getDb()
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, auth.session.user.id))
    .limit(1)
  const record = rows[0]

  if (!record) {
    return jsonError(404, 'user_not_found', 'Usuario nao encontrado.')
  }

  const check = await verifyPassword(currentPassword, record.passwordHash)
  if (!check.valid) {
    return jsonError(403, 'invalid_current_password', 'Senha atual incorreta.')
  }

  if (await verifyPassword(newPassword, record.passwordHash).then((r) => r.valid)) {
    return jsonError(400, 'password_reused', 'A nova senha deve ser diferente da atual.')
  }

  const now = new Date().toISOString()
  const passwordHash = await hashPassword(newPassword)

  // Persistencia real ANTES de qualquer resposta de sucesso. A ordem e
  // deliberada: se o UPDATE falhar, o cliente recebe erro e sabe que a senha
  // nao mudou. O inverso -- responder sucesso e tentar gravar depois -- produz
  // a mesma ilusao que F-01 existia para corrigir.
  await db.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, record.id))

  // Revoga as outras sessoes e a atual, e emite token novo para este
  // dispositivo. `revoked_at` e o que invalida o token anterior.
  await revokeOtherSessionsForUser(record.id, auth.session.session.id)
  await revokeSessionById(auth.session.session.id)

  const rotated = await createSession(record.id, {
    userAgent: auth.session.session.userAgent,
    ip: auth.session.session.ip,
  })

  const response = jsonOk({ ok: true, reauthenticated: true })
  response.headers.append('set-cookie', buildSessionCookie(rotated.token, rotated.maxAgeSeconds))
  return response
}
