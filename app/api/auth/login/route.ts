import { eq } from 'drizzle-orm'
import { getDb } from '../../../server/db/index.js'
import { users } from '../../../src/db/schema.js'
import { hashPassword, verifyPassword } from '../../../server/auth/password.js'
import { createSession, toPublicUser } from '../../../server/auth/session.js'
import { buildSessionCookie } from '../../../server/auth/cookie.js'
import { jsonError, clientIp, clientUserAgent } from '../../../server/auth/guard.js'
import { readJson, parseBody, loginSchema, badRequest } from '../../../server/auth/body.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/auth/login
 *
 * Unico ponto do sistema onde uma senha e verificada. O cliente nao recebe
 * `passwordHash` e nao faz nenhuma comparacao: envia a senha, recebe o usuario
 * publico e um cookie HttpOnly.
 *
 * A mesma mensagem responde para "email inexistente" e "senha errada".
 * Diferenciar as duas permitiria enumerar quais emails tem conta na loja.
 */
export async function POST(request: Request): Promise<Response> {
  const body = await readJson(request)
  if (body === null) return badRequest('Corpo da requisicao invalido.')

  const parsed = parseBody(body, loginSchema)
  if (!parsed.ok) return parsed.response

  const { email, password } = parsed.data
  const db = getDb()

  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1)
  const record = rows[0]

  if (!record) {
    // Consome o mesmo tempo do caminho feliz para nao vazar, por
    // temporizacao, quais emails existem na loja.
    await verifyPassword(password, 'PBKDF2$210000$00$00')
    return jsonError(401, 'invalid_credentials', 'Email ou senha incorretos.')
  }

  const check = await verifyPassword(password, record.passwordHash)
  if (!check.valid) {
    return jsonError(401, 'invalid_credentials', 'Email ou senha incorretos.')
  }

  if (!record.active) {
    return jsonError(403, 'account_inactive', 'Conta desativada. Fale com o suporte.')
  }

  // Eleva o custo de hashes gravados com iteracoes inferiores ao padrao atual.
  if (check.needsRehash) {
    const upgraded = await hashPassword(password)
    await db.update(users).set({ passwordHash: upgraded }).where(eq(users.id, record.id))
  }

  const created = await createSession(record.id, {
    userAgent: clientUserAgent(request),
    ip: clientIp(request),
  })

  const now = new Date().toISOString()
  await db.update(users).set({ lastLoginAt: now, updatedAt: now }).where(eq(users.id, record.id))

  return new Response(JSON.stringify({ user: toPublicUser(record) }), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'set-cookie': buildSessionCookie(created.token, created.maxAgeSeconds),
    },
  })
}
