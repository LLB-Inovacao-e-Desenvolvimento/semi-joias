import { getDb } from '../../../server/db/index.js'
import { users } from '../../../src/db/schema.js'
import { hashPassword } from '../../../server/auth/password.js'
import { createSession, toPublicUser, newId } from '../../../server/auth/session.js'
import { buildSessionCookie } from '../../../server/auth/cookie.js'
import { jsonError, clientIp, clientUserAgent } from '../../../server/auth/guard.js'
import { readJson, parseBody, registerSchema, badRequest } from '../../../server/auth/body.js'
import { eq } from 'drizzle-orm'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/auth/register
 *
 * Criacao de conta no servidor. Antes, `registerAndLogin` gerava o hash com
 * Web Crypto no navegador e gravava o resultado em `localStorage` -- o hash de
 * senha do novo cliente ficava no proprio dispositivo dele (S-03).
 *
 * `role` e fixado em `'user'` e NAO vem do corpo. Mesmo que o cliente envie
 * `role: 'admin'`, o Zod descarta o campo desconhecido e a linha nasce como
 * `user`. Essa e a unica forma de garantir o requisito 1 da fase: o cliente
 * nao consegue se promover.
 */
export async function POST(request: Request): Promise<Response> {
  const body = await readJson(request)
  if (body === null) return badRequest('Corpo da requisicao invalido.')

  const parsed = parseBody(body, registerSchema)
  if (!parsed.ok) return parsed.response

  const { name, email, password } = parsed.data
  const db = getDb()

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
  if (existing.length > 0) {
    return jsonError(409, 'email_taken', 'Ja existe uma conta com este email.')
  }

  const now = new Date().toISOString()
  const id = newId('usr')

  // `role` e omitido de proposito: o default do schema e 'user'.
  await db.insert(users).values({
    id,
    email,
    name,
    passwordHash: await hashPassword(password),
    role: 'user',
    active: true,
    createdAt: now,
    updatedAt: now,
  })

  const created = await createSession(id, {
    userAgent: clientUserAgent(request),
    ip: clientIp(request),
  })

  const inserted = await db.select().from(users).where(eq(users.id, id)).limit(1)

  return new Response(JSON.stringify({ user: toPublicUser(inserted[0]!) }), {
    status: 201,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'set-cookie': buildSessionCookie(created.token, created.maxAgeSeconds),
    },
  })
}
