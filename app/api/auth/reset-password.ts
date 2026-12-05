import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../../server/db/index.js'
import { users } from '../../src/db/schema.js'
import { hashPassword, validatePasswordPolicy } from '../../server/auth/password.js'
import { revokeAllSessionsForUser } from '../../server/auth/session.js'
import { readJson, parseBody, badRequest } from '../../server/auth/body.js'
import { jsonError, jsonOk } from '../../server/auth/guard.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/auth/reset-password
 *
 * Recebe o token de reset (gerado em /api/auth/forgot-password) e a nova
 * senha. Valida se o token existe, nao expirou, entao atualiza a senha do
 * usuario, limpa o token de reset e revoga todas as sessoes do usuario.
 *
 * Resposta sempre 200 em caso de sucesso, ou erro padronizado se o token for
 * invalido/expirado.
 */
export async function POST(request: Request): Promise<Response> {
  const body = await readJson(request)
  if (body === null) return badRequest('Corpo da requisicao invalido.')

  const parsed = parseBody(
    body,
    z.object({
      token: z.string().min(1, 'Token invalido'),
      password: z.string().min(8, 'A senha deve ter ao menos 8 caracteres').max(200),
    })
  )
  if (!parsed.ok) return parsed.response

  const { token, password } = parsed.data

  const policyError = validatePasswordPolicy(password)
  if (policyError) return jsonError(400, 'weak_password', policyError)

  const db = getDb()
  const now = new Date()

  // Busca o registro pelo token
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.passwordResetToken, token))
    .limit(1)

  const record = rows[0]
  if (!record) {
    return jsonError(404, 'token_invalid', 'Token de redefinicao invalido.')
  }

  // Verifica se o token nao expirou
  if (!record.passwordResetExpires || new Date(record.passwordResetExpires) <= new Date()) {
    return jsonError(410, 'token_expired', 'O link de redefinicao expirou. Solicite um novo.')
  }

  const passwordHash = await hashPassword(password)

  // Persistencia real ANTES de qualquer resposta de sucesso.
  await db
    .update(users)
    .set({
      passwordHash,
      passwordResetToken: null,
      passwordResetExpires: null,
      updatedAt: now.toISOString(),
    })
    .where(eq(users.id, record.id))

  // Revoga todas as sessoes do usuario para forcar novo login em todos os
  // dispositivos (seguranca: quem estava logado com a senha antiga cai).
  await revokeAllSessionsForUser(record.id)

  return jsonOk({
    ok: true,
    message: 'Senha redefinida com sucesso. Faça login com a nova senha.',
  })
}
