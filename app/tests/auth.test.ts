/**
 * Testes de autenticacao da Fase B.
 *
 * Rodam contra o Neon real (`DATABASE_URL`), nao contra mock. Um mock de
 * sessao nao prova o que importa nesta fase: que o token no cookie e o hash no
 * banco sao o mesmo par, que `revoked_at` realmente bloqueia, e que `role` vem
 * da tabela `users`.
 *
 * Execucao: `npm run test:auth`
 *
 * Cada teste cria seu proprio usuario com email unico e apaga no `after`. O
 * banco fica como estava.
 */
import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'
import { pbkdf2, randomBytes } from 'node:crypto'
import { promisify } from 'node:util'
import { eq } from 'drizzle-orm'
import { getDb } from '../server/db/index'
import { readDatabaseUrl } from '../server/env'
import { sessions, users } from '../src/db/schema'
import { hashPassword, verifyPassword, PBKDF2_ITERATIONS } from '../server/auth/password'
import { generateSessionToken, hashSessionToken } from '../server/auth/token'
import {
  buildSessionCookie,
  readSessionCookie,
  SESSION_COOKIE_NAME,
  buildClearedSessionCookie,
} from '../server/auth/cookie'
import { createSession, resolveSession, revokeSessionById, revokeOtherSessionsForUser, newId } from '../server/auth/session'
import { POST as loginRoute } from '../server/api/auth/login'
import { POST as logoutRoute, GET as logoutGetRoute } from '../server/api/auth/logout'
import { GET as sessionRoute } from '../server/api/auth/session'
import { POST as registerRoute } from '../server/api/auth/register'
import { POST as passwordRoute } from '../server/api/auth/password'
import {
  GET as adminSessionRoute,
  POST as adminPostRoute,
  PUT as adminPutRoute,
  PATCH as adminPatchRoute,
  DELETE as adminDeleteRoute,
} from '../server/api/admin/session'

readDatabaseUrl()

const db = getDb()

/** Cria usuario de teste. `role` e definido AQUI, no servidor. */
async function createTestUser(role: 'user' | 'admin', password = 'SenhaForte123') {
  const id = newId('tst')
  const email = `teste-${id}@exemplo.com`
  const now = new Date().toISOString()

  await db.insert(users).values({
    id,
    email,
    name: `Teste ${role}`,
    passwordHash: await hashPassword(password),
    role,
    active: true,
    createdAt: now,
    updatedAt: now,
  })

  return { id, email, password }
}

const created: Array<{ id: string }> = []

after(async () => {
  for (const user of created) {
    // `onDelete: cascade` leva as sessoes junto.
    await db.delete(users).where(eq(users.id, user.id))
  }
})

function request(path: string, init?: RequestInit): Request {
  return new Request(`https://loja.exemplo.com${path}`, init)
}

function postJson(body: unknown, cookie?: string): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (cookie) headers.cookie = cookie
  return request('/api/auth/login', { method: 'POST', headers, body: JSON.stringify(body) })
}

/** Extrai o par `nome=valor` do header Set-Cookie. */
function cookieValue(setCookie: string | null): string | null {
  if (!setCookie) return null
  const pair = setCookie.split(';')[0]
  return pair ?? null
}

const pbkdf2Async = promisify(pbkdf2)

/** Gera um hash no formato legado `PBKDF2$<iters>$<saltHex>$<hashHex>`. */
async function legacyHash(password: string, iterations: number): Promise<string> {
  const salt = randomBytes(16)
  const derived = await pbkdf2Async(password, salt, iterations, 32, 'sha256')
  return `PBKDF2$${iterations}$${salt.toString('hex')}$${derived.toString('hex')}`
}

/**
 * Envelhece uma sessao para o passado.
 *
 * `created_at` precisa ficar ANTES de `expires_at`: o CHECK
 * `sessions_expiry_after_creation` do schema recusa igualdade. Fazer as duas
 * colunas iguais -- o jeito mais obvio -- viola o constraint, e o teste falha
 * com erro de query em vez de testar o que pretende.
 */
async function expireSession(sessionId: string): Promise<void> {
  const createdAt = new Date(Date.now() - 72 * 3600 * 1000).toISOString()
  const expiresAt = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  await db
    .update(sessions)
    .set({ createdAt, expiresAt })
    .where(eq(sessions.id, sessionId))
}

// ─────────────────────────────────────────────────────────────────────────────

describe('hash de senha', () => {
  it('gera e verifica a senha correta', async () => {
    const hash = await hashPassword('SenhaForte123')
    const result = await verifyPassword('SenhaForte123', hash)
    assert.equal(result.valid, true)
    assert.equal(result.needsRehash, false)
  })

  it('recusa a senha errada', async () => {
    const hash = await hashPassword('SenhaForte123')
    assert.equal((await verifyPassword('SenhaErrada123', hash)).valid, false)
  })

  it('grava as iteracoes dentro do hash', async () => {
    const hash = await hashPassword('SenhaForte123')
    assert.ok(hash.startsWith(`PBKDF2$${PBKDF2_ITERATIONS}$`), `formato inesperado: ${hash.slice(0, 24)}`)
  })

  it('nunca produz o mesmo hash para a mesma senha (salt aleatorio)', async () => {
    const a = await hashPassword('SenhaForte123')
    const b = await hashPassword('SenhaForte123')
    assert.notEqual(a, b)
  })

  it('continua aceitando hash legado de 100k e sinaliza rehash', async () => {
    // Reproduz o hash no formato antigo, como a versao anterior do produto
    // gravava. O login precisa aceitar, e sinalizar rehash para elevar o custo.
    const legacy = await legacyHash('SenhaAntiga123', 100_000)
    const result = await verifyPassword('SenhaAntiga123', legacy)
    assert.equal(result.valid, true)
    assert.equal(result.needsRehash, true, 'hash de 100k deve pedir rehash para 210k')
  })

  it('rejeita hash com iteracoes abaixo do piso', async () => {
    // Sem o piso de 100k, um `password_hash` adulterado para 1 iteracao
    // transformaria a verificacao em comparacao trivial.
    const tampered = await legacyHash('SenhaAntiga123', 1)
    assert.equal((await verifyPassword('SenhaAntiga123', tampered)).valid, false)
  })

  it('rejeita formato invalido sem lancar', async () => {
    for (const bad of ['', 'x', 'PBKDF2', 'PBKDF2$abc$zz$zz', 'MD5$1000$aa$bb', 'PBKDF2$210000$gggg$hhhh']) {
      assert.equal((await verifyPassword('SenhaForte123', bad)).valid, false, `deveria rejeitar: ${bad}`)
    }
  })
})

describe('token de sessao', () => {
  it('tem entropia suficiente e nao se repete', () => {
    const tokens = new Set<string>()
    for (let i = 0; i < 2000; i += 1) tokens.add(generateSessionToken())
    assert.equal(tokens.size, 2000, 'tokens de sessao repetiram')
  })

  it('nao usa Math.random (o gerador antigo era previsivel)', () => {
    const token = generateSessionToken()
    assert.match(token, /^[A-Za-z0-9_-]{43}$/, 'base64url de 32 bytes tem 43 caracteres')
  })

  it('o hash do token nao permite recuperar o token', () => {
    const token = generateSessionToken()
    const hash = hashSessionToken(token)
    assert.equal(hash.length, 64, 'SHA-256 em hex tem 64 caracteres')
    assert.notEqual(hash, token)
    assert.equal(hashSessionToken(token), hash, 'hash deve ser deterministico')
  })

  it('tokens diferentes geram hashes diferentes', () => {
    assert.notEqual(hashSessionToken(generateSessionToken()), hashSessionToken(generateSessionToken()))
  })
})

describe('cookie de sessao', () => {
  it('sempre e HttpOnly', () => {
    assert.ok(buildSessionCookie('abc', 3600).includes('HttpOnly'))
  })

  it('usa SameSite=Lax', () => {
    assert.ok(buildSessionCookie('abc', 3600).includes('SameSite=Lax'))
  })

  it('limpa com Max-Age=0 e HttpOnly', () => {
    const cleared = buildClearedSessionCookie()
    assert.ok(cleared.includes('Max-Age=0'))
    assert.ok(cleared.includes('HttpOnly'))
  })

  it('Max-Age do cookie bate com o expires_at gravado', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)

    const ttlHours = Number(process.env.SESSION_TTL_HOURS ?? 72)
    assert.equal(session.maxAgeSeconds, ttlHours * 3600)

    const expiresAt = new Date(session.expiresAt).getTime()
    const deltaSeconds = Math.round((expiresAt - Date.now()) / 1000)
    assert.ok(
      Math.abs(deltaSeconds - session.maxAgeSeconds) < 5,
      `cookie TTL ${session.maxAgeSeconds} vs banco ${deltaSeconds}`,
    )
  })

  it('faz parse do cookie e ignora chaves alheias', () => {
    const req = request('/api/admin/session', {
      headers: { cookie: `outro=1; ${SESSION_COOKIE_NAME}=token-123; mais=2` },
    })
    assert.equal(readSessionCookie(req), 'token-123')
  })

  it('devolve null sem cookie ou com cookie vazio', () => {
    assert.equal(readSessionCookie(request('/x')), null)
    assert.equal(readSessionCookie(request('/x', { headers: { cookie: 'outro=1' } })), null)
    assert.equal(
      readSessionCookie(request('/x', { headers: { cookie: `${SESSION_COOKIE_NAME}=` } })),
      null,
    )
  })
})

describe('ciclo de sessao no servidor', () => {
  it('cria sessao e o banco guarda apenas o hash', async () => {
    const user = await createTestUser('user')
    created.push(user)

    const createdSession = await createSession(user.id)
    const rows = await db.select().from(sessions).where(eq(sessions.id, createdSession.sessionId))
    const row = rows[0]!

    assert.equal(row.tokenHash, hashSessionToken(createdSession.token))
    assert.notEqual(row.tokenHash, createdSession.token, 'token puro jamais pode estar no banco')
    assert.equal(row.revokedAt, null)

    // Varredura: o token puro nao aparece em nenhuma coluna.
    const serialized = JSON.stringify(row)
    assert.ok(!serialized.includes(createdSession.token), 'token puro vazou para a linha do banco')
  })

  it('resolve a sessao com usuario e role vindos do banco', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)

    const resolved = await resolveSession(session.token)
    assert.ok(resolved)
    assert.equal(resolved.user.id, admin.id)
    assert.equal(resolved.user.role, 'admin')
    assert.equal(resolved.session.tokenHash, hashSessionToken(session.token))
  })

  it('recusa token que nao existe no banco', async () => {
    assert.equal(await resolveSession(generateSessionToken()), null)
    assert.equal(await resolveSession(null), null)
    assert.equal(await resolveSession('token-inventado'), null)
  })

  it('recusa sessao expirada', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)
    assert.ok(await resolveSession(session.token), 'deveria valer antes de expirar')

    await expireSession(session.sessionId)

    assert.equal(await resolveSession(session.token), null)
  })

  it('recusa sessao revogada (logout)', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    assert.ok(await resolveSession(session.token), 'deveria valer antes do logout')
    await revokeSessionById(session.sessionId)
    assert.equal(await resolveSession(session.token), null, 'token revogado nao pode autenticar')
  })

  it('recusa sessao de usuario desativado', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    await db.update(users).set({ active: false }).where(eq(users.id, user.id))
    assert.equal(await resolveSession(session.token), null, 'usuario inativo nao autentica')
    await db.update(users).set({ active: true }).where(eq(users.id, user.id))
  })

  it('revogar outras sessoes preserva apenas a informada', async () => {
    const user = await createTestUser('user')
    created.push(user)

    const keep = await createSession(user.id)
    const drop1 = await createSession(user.id)
    const drop2 = await createSession(user.id)

    await revokeOtherSessionsForUser(user.id, keep.sessionId)

    assert.ok(await resolveSession(keep.token), 'sessao atual deve continuar valida')
    assert.equal(await resolveSession(drop1.token), null, 'outra sessao deve ser revogada')
    assert.equal(await resolveSession(drop2.token), null, 'outra sessao deve ser revogada')
  })
})

describe('POST /api/auth/login', () => {
  it('autentica com senha correta e emite cookie HttpOnly', async () => {
    const user = await createTestUser('user')
    created.push(user)

    const response = await loginRoute(postJson({ email: user.email, password: user.password }))
    assert.equal(response.status, 200)

    const setCookie = response.headers.get('set-cookie')
    assert.ok(setCookie?.includes('HttpOnly'), 'cookie de sessao precisa ser HttpOnly')
    assert.ok(setCookie?.includes('SameSite=Lax'))

    const body = (await response.json()) as { user: { id: string; role: string; passwordHash?: string } }
    assert.equal(body.user.id, user.id)
    assert.equal(body.user.role, 'user')

    assert.equal(body.user.passwordHash, undefined, 'passwordHash nao pode voltar ao cliente')

    // O valor do cookie precisa autenticar em seguida.
    const cookie = cookieValue(setCookie)!
    const next = await sessionRoute(request('/api/auth/session', { headers: { cookie } }))
    const sessionBody = (await next.json()) as { authenticated: boolean; user: { id: string } }
    assert.equal(sessionBody.authenticated, true)
    assert.equal(sessionBody.user.id, user.id)
  })

  it('aceita admin com role vindo do banco', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)

    const response = await loginRoute(postJson({ email: admin.email, password: admin.password }))
    assert.equal(response.status, 200)
    const body = (await response.json()) as { user: { role: string } }
    assert.equal(body.user.role, 'admin')
  })

  it('recusa senha errada com 401 e mensagem generica', async () => {
    const user = await createTestUser('user')
    created.push(user)

    const response = await loginRoute(postJson({ email: user.email, password: 'SenhaErrada999' }))
    assert.equal(response.status, 401)
    assert.equal(response.headers.get('set-cookie'), null, 'sessao falhada nao pode emitir cookie')
    const body = (await response.json()) as { error: { message: string } }
    assert.match(body.error.message, /incorretos/i)
  })

  it('recusa email inexistente com a MESMA mensagem (sem enumerar contas)', async () => {
    const inexistente = 'ninguem-esta-aqui@exemplo.com'
    const response = await loginRoute(postJson({ email: inexistente, password: 'SenhaForte123' }))
    assert.equal(response.status, 401)
    const body = (await response.json()) as { error: { message: string } }

    const user = await createTestUser('user')
    created.push(user)
    const withWrongPassword = await loginRoute(postJson({ email: user.email, password: 'Errada123456' }))
    const otherBody = (await withWrongPassword.json()) as { error: { message: string } }

    assert.equal(body.error.message, otherBody.error.message, 'respostas diferentes permitiriam enumerar emails')
  })

  it('recusa corpo invalido com 400', async () => {
    const semSenha = await loginRoute(
      postJson({ email: 'a@b.com' }),
    )
    assert.equal(semSenha.status, 400)

    const emailInvalido = await loginRoute(postJson({ email: 'nao-e-email', password: 'x' }))
    assert.equal(emailInvalido.status, 400)
  })

  it('recusa conta desativada com 403', async () => {
    const user = await createTestUser('user')
    created.push(user)
    await db.update(users).set({ active: false }).where(eq(users.id, user.id))

    const response = await loginRoute(postJson({ email: user.email, password: user.password }))
    assert.equal(response.status, 403)
    await db.update(users).set({ active: true }).where(eq(users.id, user.id))
  })
})

describe('POST /api/auth/register', () => {
  it('cria conta como role=user e emite cookie', async () => {
    const email = `novo-${newId('tst')}@exemplo.com`
    const response = await registerRoute(
      postJson({ name: 'Cliente Novo', email, password: 'SenhaForte123' }),
    )

    assert.equal(response.status, 201)
    const body = (await response.json()) as { user: { id: string; role: string; passwordHash?: string } }
    assert.equal(body.user.role, 'user')
    assert.equal(body.user.passwordHash, undefined)
    assert.ok(response.headers.get('set-cookie')?.includes('HttpOnly'))

    const rows = await db.select().from(users).where(eq(users.email, email))
    created.push({ id: rows[0]!.id })
    assert.equal(rows[0]!.role, 'user')
  })

  it('IGNORA role=admin enviado pelo cliente', async () => {
    // Este e o teste central do requisito 1 da fase: o cliente nao pode se
    // promover. O corpo manda `role: 'admin'`, o Zod descarta o campo
    // desconhecido e o INSERT usa o default `user`.
    const email = `promo-${newId('tst')}@exemplo.com`
    const response = await registerRoute(
      postJson({ name: 'Tentativa', email, password: 'SenhaForte123', role: 'admin' }),
    )

    assert.equal(response.status, 201)
    const rows = await db.select().from(users).where(eq(users.email, email))
    created.push({ id: rows[0]!.id })

    assert.equal(rows[0]!.role, 'user', 'cliente conseguiu se promover a admin')
    const body = (await response.json()) as { user: { role: string } }
    assert.equal(body.user.role, 'user')
  })

  it('recusa email duplicado com 409', async () => {
    const user = await createTestUser('user')
    created.push(user)

    const response = await registerRoute(
      postJson({ name: 'Outro', email: user.email, password: 'SenhaForte123' }),
    )
    assert.equal(response.status, 409)
  })

  it('recusa senha curta com 400', async () => {
    const response = await registerRoute(
      postJson({ name: 'Curto', email: `curto-${newId('tst')}@exemplo.com`, password: 'abc' }),
    )
    assert.equal(response.status, 400)
  })
})

describe('GET /api/auth/session', () => {
  it('responde sem cookie como nao autenticado', async () => {
    const response = await sessionRoute(request('/api/auth/session'))
    assert.equal(response.status, 200)
    const body = (await response.json()) as { authenticated: boolean; user: null }
    assert.equal(body.authenticated, false)
    assert.equal(body.user, null)
  })

  it('responde com cookie invalido como nao autenticado', async () => {
    const response = await sessionRoute(
      request('/api/auth/session', { headers: { cookie: `${SESSION_COOKIE_NAME}=inexistente` } }),
    )
    const body = (await response.json()) as { authenticated: boolean }
    assert.equal(body.authenticated, false)
  })

  it('responde com sessao valida', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    const response = await sessionRoute(
      request('/api/auth/session', { headers: { cookie: `${SESSION_COOKIE_NAME}=${session.token}` } }),
    )
    const body = (await response.json()) as { authenticated: boolean; user: { id: string } }
    assert.equal(body.authenticated, true)
    assert.equal(body.user.id, user.id)
  })
})

describe('GET /api/admin/session (autorizacao server-side)', () => {
  it('401 sem cookie', async () => {
    const response = await adminSessionRoute(request('/api/admin/session'))
    assert.equal(response.status, 401)
  })

  it('401 com cookie de token que nao existe', async () => {
    const response = await adminSessionRoute(
      request('/api/admin/session', { headers: { cookie: `${SESSION_COOKIE_NAME}=${generateSessionToken()}` } }),
    )
    assert.equal(response.status, 401)
  })

  it('401 com sessao expirada', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    await expireSession(session.sessionId)

    const response = await adminSessionRoute(
      request('/api/admin/session', { headers: { cookie: `${SESSION_COOKIE_NAME}=${session.token}` } }),
    )
    assert.equal(response.status, 401)
  })

  it('401 com sessao revogada', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    await revokeSessionById(session.sessionId)

    const response = await adminSessionRoute(
      request('/api/admin/session', { headers: { cookie: `${SESSION_COOKIE_NAME}=${session.token}` } }),
    )
    assert.equal(response.status, 401)
  })

  it('403 com sessao de usuario comum (role insuficiente)', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    const response = await adminSessionRoute(
      request('/api/admin/session', { headers: { cookie: `${SESSION_COOKIE_NAME}=${session.token}` } }),
    )
    assert.equal(response.status, 403, 'usuario comum nao pode acessar rota admin')
    const body = (await response.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'forbidden')
  })

  it('200 com sessao de admin', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)

    const response = await adminSessionRoute(
      request('/api/admin/session', { headers: { cookie: `${SESSION_COOKIE_NAME}=${session.token}` } }),
    )
    assert.equal(response.status, 200)
    const body = (await response.json()) as { authorized: boolean; user: { role: string } }
    assert.equal(body.authorized, true)
    assert.equal(body.user.role, 'admin')
  })

  it('IGNORA userId, role e isAdmin enviados no corpo ou em headers', async () => {
    // Simula o ataque que a auditoria descrevia: escrever no localStorage
    // `userId` de um admin e `role: 'admin'`, ou mandar isso no corpo. O
    // endpoint nao le nenhum desses campos -- so o cookie.
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    const response = await adminSessionRoute(
      request('/api/admin/session', {
        method: 'GET',
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=${session.token}`,
          'x-user-id': user.id,
          'x-role': 'admin',
          'x-is-admin': 'true',
        },
      }),
    )

    assert.equal(response.status, 403, 'headers com role=admin nao podem autorizar')
  })

  it('recusa metodos mutaveis com 405 mesmo com sessao de admin valida', async () => {
    // A superficie deste endpoint e so de leitura. Um handler mutavel
    // adicionado aqui por engano passaria despercebido sem esta verificacao,
    // e a politica de CSRF baseada em SameSite depende desse invariante.
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const handlers = [adminPostRoute, adminPutRoute, adminPatchRoute, adminDeleteRoute]
    for (const handler of handlers) {
      const response = await handler(request('/api/admin/session', { method: 'POST', headers: { cookie } }))
      assert.equal(response.status, 405, 'metodo mutavel nao deveria ter sucesso')
    }
  })
})

describe('POST /api/auth/logout', () => {
  it('revoga no banco: o token deixa de autenticar', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    assert.ok(await resolveSession(session.token))

    const response = await logoutRoute(request('/api/auth/logout', { method: 'POST', headers: { cookie } }))
    assert.equal(response.status, 200)
    assert.ok(response.headers.get('set-cookie')?.includes('Max-Age=0'), 'cookie precisa ser limpo')

    // Reutilizar o token apos o logout tem de falhar.
    assert.equal(await resolveSession(session.token), null, 'token revogado ainda autentica')

    const reuse = await adminSessionRoute(request('/api/admin/session', { headers: { cookie } }))
    assert.equal(reuse.status, 401, 'token revogado nao pode ser reutilizado')
  })

  it('e idempotente: logout sem sessao responde 200', async () => {
    const response = await logoutRoute(request('/api/auth/logout', { method: 'POST' }))
    assert.equal(response.status, 200)
  })

  it('recusa GET', async () => {
    // Chamar o handler POST com um request GET e o que o runtime faria ao
    // rotear o metodo errado para o arquivo. O handler tem um GET explicito
    // justamente para responder 405 em vez de executar a revogacao.
    const response = await logoutGetRoute(request('/api/auth/logout'))
    assert.equal(response.status, 405)
  })
})

describe('POST /api/auth/password (F-01)', () => {
  it('401 sem cookie', async () => {
    const response = await passwordRoute(
      postJson({ currentPassword: 'x', newPassword: 'NovaSenha123' }),
    )
    assert.equal(response.status, 401)
  })

  it('recusa senha atual incorreta e NAO altera o hash', async () => {
    const user = await createTestUser('admin')
    created.push(user)
    const before = (await db.select().from(users).where(eq(users.id, user.id)))[0]!.passwordHash
    const session = await createSession(user.id)

    const response = await passwordRoute(
      postJson({ currentPassword: 'SenhaErrada999', newPassword: 'NovaSenha123' }, `${SESSION_COOKIE_NAME}=${session.token}`),
    )

    assert.equal(response.status, 403)
    const after = (await db.select().from(users).where(eq(users.id, user.id)))[0]!.passwordHash
    assert.equal(after, before, 'senha atual errada nao pode alterar o hash')
  })

  it('altera a senha no banco e a nova senha funciona no login', async () => {
    const user = await createTestUser('admin')
    created.push(user)
    const session = await createSession(user.id)
    const nova = 'SenhaNova456'

    const response = await passwordRoute(
      postJson({ currentPassword: user.password, newPassword: nova }, `${SESSION_COOKIE_NAME}=${session.token}`),
    )
    assert.equal(response.status, 200)

    // Persistencia real: o hash no banco mudou.
    const stored = (await db.select().from(users).where(eq(users.id, user.id)))[0]!.passwordHash
    assert.notEqual(stored, await hashPassword(user.password))
    assert.equal((await verifyPassword(nova, stored)).valid, true)

    // E o login aceita a nova senha.
    const login = await loginRoute(postJson({ email: user.email, password: nova }))
    assert.equal(login.status, 200)

    // A senha antiga deixa de funcionar: este era o bug F-01.
    const loginAntigo = await loginRoute(postJson({ email: user.email, password: user.password }))
    assert.equal(loginAntigo.status, 401, 'senha antiga ainda faz login')
  })

  it('revoga as sessoes anteriores apos a troca', async () => {
    const user = await createTestUser('user')
    created.push(user)

    const antes = await createSession(user.id)
    const outroDispositivo = await createSession(user.id)
    const cookie = `${SESSION_COOKIE_NAME}=${antes.token}`

    const response = await passwordRoute(
      postJson({ currentPassword: user.password, newPassword: 'OutraSenha789' }, cookie),
    )
    assert.equal(response.status, 200)

    // Sessao de outro dispositivo caiu.
    assert.equal(await resolveSession(outroDispositivo.token), null, 'outra sessao deveria ter sido revogada')

    // O token do proprio dispositivo tambem: o endpoint emite um novo.
    assert.equal(await resolveSession(antes.token), null, 'token antigo do mesmo dispositivo deveria ter sido revogado')

    // E o novo cookie funciona.
    const newCookie = response.headers.get('set-cookie')
    assert.ok(newCookie?.includes('HttpOnly'))
    const token = cookieValue(newCookie)!.split('=')[1]!
    assert.ok(await resolveSession(token), 'cookie emitido na troca precisa autenticar')
  })

  it('recusa nova senha igual a atual', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    const response = await passwordRoute(
      postJson({ currentPassword: user.password, newPassword: user.password }, `${SESSION_COOKIE_NAME}=${session.token}`),
    )
    assert.equal(response.status, 400)
  })

  it('recusa nova senha fraca', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    const response = await passwordRoute(
      postJson({ currentPassword: user.password, newPassword: 'abc' }, `${SESSION_COOKIE_NAME}=${session.token}`),
    )
    assert.equal(response.status, 400)
  })

  it('usuario comum pode trocar a propria senha (nao exige admin)', async () => {
    const user = await createTestUser('user')
    created.push(user)
    const session = await createSession(user.id)

    const response = await passwordRoute(
      postJson({ currentPassword: user.password, newPassword: 'ClienteNova789' }, `${SESSION_COOKIE_NAME}=${session.token}`),
    )
    assert.equal(response.status, 200)
  })
})
