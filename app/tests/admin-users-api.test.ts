/**
 * Integracao do endpoint `/api/admin/users` contra o Neon REAL.
 *
 * Nao ha mock de sessao nem de banco: um mock nao provaria o que importa
 * aqui — que `requireAdmin` le `users.role` do banco, que a listagem vem da
 * tabela `users` e que as alteracoes (ativar/desativar/excluir) sao
 * PERSISTIDAS (conferidas lendo a tabela direto, nunca so pelo status HTTP).
 *
 * O que fica provado:
 * 1. GET sem cookie            -> 401
 * 2. GET com sessao de cliente -> 403
 * 3. GET com sessao de admin   -> 200, com a lista real e SEM `passwordHash`
 * 4. PUT desativa o cliente    -> 200 E a tabela `users` confere
 * 5. PUT no proprio admin      -> 400 (nao pode se trancar fora do painel)
 * 6. PUT de id inexistente     -> 404
 * 7. DELETE do cliente         -> 200 E a linha some (sessoes caem por cascade)
 * 8. DELETE de id inexistente  -> 404
 *
 * SEGURANCA DO TESTE: as linhas criadas aqui sao temporarias e removidas no
 * `after` (o `on delete cascade` leva as sessoes junto).
 *
 * Execucao: npm run test:auth -- tests/admin-users-api.test.ts
 */
import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'
import { eq } from 'drizzle-orm'
import { getDb } from '../server/db/index'
import { readDatabaseUrl } from '../server/env'
import { users, sessions } from '../src/db/schema'
import { hashPassword } from '../server/auth/password'
import { createSession, newId } from '../server/auth/session'
import { SESSION_COOKIE_NAME } from '../server/auth/cookie'
import { GET as usersGet, PUT as usersPut, DELETE as usersDelete } from '../server/api/admin/users'

readDatabaseUrl()

const db = getDb()

async function createTestUser(role: 'user' | 'admin') {
  const id = newId('tst')
  const email = `usuarios-${id}@exemplo.com`
  const now = new Date().toISOString()

  await db.insert(users).values({
    id,
    email,
    name: `Teste ${role}`,
    passwordHash: await hashPassword('SenhaForte123'),
    role,
    active: true,
    createdAt: now,
    updatedAt: now,
  })

  return { id, email }
}

const created: Array<{ id: string }> = []

after(async () => {
  for (const user of created) {
    await db.delete(users).where(eq(users.id, user.id))
  }
})

function request(path: string, init?: RequestInit): Request {
  return new Request(`https://loja.exemplo.com${path}`, init)
}

function jsonRequest(method: string, body: unknown, cookie?: string): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (cookie) headers.cookie = cookie
  return request('/api/admin/users', { method, headers, body: JSON.stringify(body) })
}

describe('GET /api/admin/users', () => {
  it('401 sem cookie', async () => {
    const response = await usersGet(request('/api/admin/users'))
    assert.equal(response.status, 401)
  })

  it('403 com sessao de usuario comum', async () => {
    const client = await createTestUser('user')
    created.push(client)
    const session = await createSession(client.id)

    const response = await usersGet(
      request('/api/admin/users', { headers: { cookie: `${SESSION_COOKIE_NAME}=${session.token}` } }),
    )
    assert.equal(response.status, 403)
  })

  it('200 com sessao de admin: lista real do banco, sem passwordHash', async () => {
    const admin = await createTestUser('admin')
    const client = await createTestUser('user')
    created.push(admin, client)
    const session = await createSession(admin.id)

    const response = await usersGet(
      request('/api/admin/users', { headers: { cookie: `${SESSION_COOKIE_NAME}=${session.token}` } }),
    )
    assert.equal(response.status, 200)

    const body = (await response.json()) as { data: Array<Record<string, unknown>> }
    assert.ok(Array.isArray(body.data))
    assert.ok(body.data.some(u => u.id === client.id), 'usuario criado no banco nao apareceu na lista')

    // O hash de senha nao pode existir na resposta, em nenhuma linha.
    for (const user of body.data) {
      assert.equal(user.passwordHash, undefined)
      assert.equal(user.passwordResetToken, undefined)
    }
    assert.ok(!JSON.stringify(body).includes('PBKDF2'), 'a resposta nao pode conter hash de senha')
  })
})

describe('PUT /api/admin/users', () => {
  it('desativa o usuario e a mudanca fica no banco', async () => {
    const admin = await createTestUser('admin')
    const client = await createTestUser('user')
    created.push(admin, client)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersPut(jsonRequest('PUT', { id: client.id, active: false }, cookie))
    assert.equal(response.status, 200)

    const body = (await response.json()) as { data: { id: string; active: boolean } }
    assert.equal(body.data.active, false)

    // Persistencia real: a tabela confere.
    const rows = await db.select().from(users).where(eq(users.id, client.id))
    assert.equal(rows[0]!.active, false)
  })

  it('altera o perfil do usuario e a mudanca fica no banco', async () => {
    const admin = await createTestUser('admin')
    const client = await createTestUser('user')
    created.push(admin, client)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersPut(jsonRequest('PUT', { id: client.id, role: 'admin', name: 'Cliente V promoted' }, cookie))
    assert.equal(response.status, 200)

    const rows = await db.select().from(users).where(eq(users.id, client.id))
    assert.equal(rows[0]!.role, 'admin')
    assert.equal(rows[0]!.name, 'Cliente V promoted')
  })

  it('recusa desativar o proprio admin (auto-trancamento)', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersPut(jsonRequest('PUT', { id: admin.id, active: false }, cookie))
    assert.equal(response.status, 400)

    const rows = await db.select().from(users).where(eq(users.id, admin.id))
    assert.equal(rows[0]!.active, true, 'o admin nao pode se desativar')
  })

  it('404 para id inexistente (sem fingir que alterou algo)', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersPut(jsonRequest('PUT', { id: 'nao-existe-123', active: false }, cookie))
    assert.equal(response.status, 404)
  })

  it('400 para corpo invalido', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersPut(jsonRequest('PUT', { id: 'x', role: 'superusuario' }, cookie))
    assert.equal(response.status, 400)
  })
})

describe('DELETE /api/admin/users', () => {
  it('exclui o usuario: a linha some e as sessoes caem por cascade', async () => {
    const admin = await createTestUser('admin')
    const client = await createTestUser('user')
    created.push(admin)
    const session = await createSession(admin.id)
    const clientSession = await createSession(client.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersDelete(
      request(`/api/admin/users?id=${client.id}`, { method: 'DELETE', headers: { cookie } }),
    )
    assert.equal(response.status, 200)

    const rows = await db.select().from(users).where(eq(users.id, client.id))
    assert.equal(rows.length, 0, 'a linha do usuario ainda esta no banco')

    const sessoes = await db.select().from(sessions).where(eq(sessions.userId, client.id))
    assert.equal(sessoes.length, 0, 'a sessao do usuario excluido sobreviveu')
    assert.ok(clientSession.token)
  })

  it('404 para id inexistente', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersDelete(
      request('/api/admin/users?id=nao-existe-123', { method: 'DELETE', headers: { cookie } }),
    )
    assert.equal(response.status, 404)
  })

  it('recusa excluir o proprio admin', async () => {
    const admin = await createTestUser('admin')
    created.push(admin)
    const session = await createSession(admin.id)
    const cookie = `${SESSION_COOKIE_NAME}=${session.token}`

    const response = await usersDelete(
      request(`/api/admin/users?id=${admin.id}`, { method: 'DELETE', headers: { cookie } }),
    )
    assert.equal(response.status, 400)

    const rows = await db.select().from(users).where(eq(users.id, admin.id))
    assert.equal(rows.length, 1, 'o proprio admin nao pode se excluir')
  })
})
