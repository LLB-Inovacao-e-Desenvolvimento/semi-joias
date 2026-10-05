import { randomBytes } from 'node:crypto'
import { and, eq, isNull, lt, sql } from 'drizzle-orm'
import { getDb } from '../db/index.js'
import { sessions, users, type SessionRow, type UserRow } from '../../src/db/schema.js'
import { generateSessionToken, hashSessionToken } from './token.js'
import { sessionCookieMaxAgeSeconds } from './cookie.js'

/**
 * Ciclo de vida da sessao, do ponto de vista do servidor.
 *
 * Este modulo e a unica fronteira onde "quem e o usuario" e decidido. Tudo
 * que vier do cliente -- `userId`, `role`, `isAdmin`, `token` em header ou
 * corpo -- e tratado como dado nao confiavel e nunca como prova de identidade.
 */

export interface AuthenticatedUser {
  id: string
  email: string
  name: string
  role: 'user' | 'admin'
  active: boolean
}

export interface ActiveSession {
  session: SessionRow
  user: AuthenticatedUser
}

/**
 * Projecao do usuario para o cliente.
 *
 * `passwordHash` nao aparece aqui, e isso e o ponto. Antes, `loginUser`
 * devolvia o objeto `User` inteiro, que inclui `passwordHash`, e o `LoginPage`
 * escrevia esse objeto inteiro em `localStorage` -- o hash de senha de cada
 * usuario ficava no disco do visitante (S-03).
 */
export function toPublicUser(user: Pick<UserRow, 'id' | 'email' | 'name' | 'role' | 'active'>): AuthenticatedUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    active: user.active,
  }
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(12).toString('hex')}`
}

/**
 * Cria a sessao e devolve o token em texto puro.
 *
 * O token puro existe apenas no retorno desta funcao. Quem chama o coloca no
 * cookie HttpOnly e o descarta. O banco recebe somente o SHA-256.
 */
export async function createSession(
  userId: string,
  meta: { userAgent?: string | null; ip?: string | null } = {},
): Promise<{ token: string; sessionId: string; expiresAt: Date; maxAgeSeconds: number }> {
  const db = getDb()
  const token = generateSessionToken()
  const tokenHash = hashSessionToken(token)
  const sessionId = newId('ses')
  const maxAgeSeconds = sessionCookieMaxAgeSeconds()
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000)
  const now = new Date()

  await db.insert(sessions).values({
    id: sessionId,
    tokenHash,
    userId,
    expiresAt: expiresAt.toISOString(),
    revokedAt: null,
    createdAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
    userAgent: meta.userAgent?.slice(0, 512) ?? null,
    ip: meta.ip?.slice(0, 64) ?? null,
  })

  return { token, sessionId, expiresAt, maxAgeSeconds }
}

/**
 * Valida o token e devolve a sessao + usuario, ou `null`.
 *
 * A ordem das verificacoes importa:
 *
 * 1. Hasheia o token e busca pelo `token_hash`. Se o token nao existir no
 *    banco, para aqui. Isso ja e uma comparacao por indice unico, o que evita
 *    que um token aleatorio seja comparado byte a byte.
 * 2. `revokedAt` preenchido significa logout ou troca de senha: invalido
 *    imediatamente, sem esperar o TTL.
 * 3. `expiresAt` no passado: invalido.
 * 4. `users.active = false`: invalido, para desativar acesso sem apagar conta.
 * 5. `role` vem do registro em `users`, nunca do corpo da requisicao.
 *
 * `neon-http` nao suporta transacoes interativas, mas esta consulta e uma
 * unica sentenca com JOIN, o que garante leitura consistente entre sessao e
 * usuario sem BEGIN/COMMIT.
 */
export async function resolveSession(token: string | null): Promise<ActiveSession | null> {
  if (!token) return null

  const db = getDb()
  const tokenHash = hashSessionToken(token)

  const rows = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1)

  const row = rows[0]
  if (!row) return null

  const now = Date.now()
  const expiresAt = new Date(row.session.expiresAt).getTime()
  const createdAt = new Date(row.session.createdAt).getTime()

  if (row.session.revokedAt !== null) return null
  // O CHECK `sessions_expiry_after_creation` garante expiresAt > createdAt no
  // banco, mas a checagem aqui e em tempo real: `now` pode ter passado.
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return null
  if (!Number.isFinite(createdAt) || createdAt > now + 60_000) return null
  if (!row.user.active) return null

  return { session: row.session, user: toPublicUser(row.user) }
}

/**
 * Atualiza `last_seen_at`, sem await.
 *
 * Chamado a cada requisicao autenticada. Fire-and-forget de proposito: um
 * UPDATE por request dobra as escritas no banco por causa de um campo que
 * serve apenas para diagnostico. `.catch()` existe porque promessa rejeitada
 * sem handler derruba o processo em Node.
 */
export function touchSession(sessionId: string): void {
  try {
    void getDb()
      .update(sessions)
      .set({ lastSeenAt: new Date().toISOString() })
      .where(eq(sessions.id, sessionId))
      .catch(() => undefined)
  } catch {
    // `getDb()` pode lancar se o ambiente nao tem DATABASE_URL.
  }
}

/** Revoga uma sessao especifica. Idempotente. */
export async function revokeSessionById(sessionId: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)))
}

/** Revoga todas as sessoes de um usuario. */
export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)))
}

/**
 * Revoga todas as sessoes de um usuario EXCETO a informada.
 *
 * Politica adotada na troca de senha: o dispositivo que executou a troca
 * continua autenticado, os demais caem. Exigir novo login no proprio
 * dispositivo que acabou de trocar a senha seria hostil sem ganho de
 * seguranca -- quem roubou a senha antiga nao tem o cookie de sessao novo.
 */
export async function revokeOtherSessionsForUser(userId: string, keepSessionId: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(
      and(
        eq(sessions.userId, userId),
        isNull(sessions.revokedAt),
        sql`${sessions.id} <> ${keepSessionId}`,
      ),
    )
}

/**
 * Remove sessoes expiradas ha mais de `graceHours`.
 *
 * `graceHours` evita que uma sessao que estava valida durante um comando de
 * limpeza seja removida no instante seguinte.
 */
export async function purgeExpiredSessions(graceHours = 24): Promise<number> {
  const cutoff = new Date(Date.now() - graceHours * 60 * 60 * 1000).toISOString()

  const deleted = await getDb()
    .delete(sessions)
    .where(and(lt(sessions.expiresAt, cutoff), sql`${sessions.revokedAt} IS NOT NULL`))

  return Array.isArray(deleted) ? deleted.length : 0
}
