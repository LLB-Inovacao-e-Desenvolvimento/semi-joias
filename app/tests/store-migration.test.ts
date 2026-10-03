/**
 * S-03 em disco: o payload legado do `joias-app` sobreviveu a Fase B.
 *
 * Remover `passwordHash` do tipo `User` resolve o problema para writes novos.
 * O que precisa ser provado aqui e que o que JA estava gravado no navegador do
 * visitante nao sobrevive a hidratacao -- nem o hash, nem o bloco `auth` que
 * permitia editar `isAdmin` no localStorage.
 *
 * These sao funcoes puras, sem DOM: nao ha jsdom no projeto e nao vale
 * adicionar. O que esta em teste e a transformacao, nao o `persist`.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  LEGACY_PERSIST_VERSION,
  PERSIST_VERSION,
  mergePersistedState,
  sanitizePersistedState,
} from '../src/stores/persist-migration'

/** Payload como a versao anterior do produto gravava. */
function legacyPayload(): Record<string, unknown> {
  return {
    products: [{ id: 'p1', name: 'Anel Solitario' }],
    users: [
      {
        id: 'u1',
        name: 'Maria',
        email: 'maria@example.com',
        role: 'user',
        active: true,
        createdAt: '2024-01-01T00:00:00.000Z',
        passwordHash: 'PBKDF2$210000$aaaa$bbbb',
      },
      {
        id: 'u2',
        name: 'Admin',
        email: 'admin@example.com',
        role: 'admin',
        active: true,
        createdAt: '2024-01-01T00:00:00.000Z',
        passwordHash: 'PBKDF2$100000$cccc$dddd',
      },
    ],
    storeConfig: { storeName: 'Semi Joias' },
    auth: {
      user: { id: 'u2', email: 'admin@example.com', role: 'admin' },
      token: 'fake.jwt.token',
      isAdmin: true,
      loading: false,
    },
  }
}

describe('migracao do payload persistido (S-03)', () => {
  it('numera a versao nova acima da legada', () => {
    assert.equal(LEGACY_PERSIST_VERSION, 0)
    assert.ok(
      PERSIST_VERSION > LEGACY_PERSIST_VERSION,
      'sem isso o `migrate` do zustand nunca roda para o payload antigo',
    )
  })

  it('remove passwordHash de todos os usuarios', () => {
    const safe = sanitizePersistedState(legacyPayload())
    const users = safe.users as Array<Record<string, unknown>>

    assert.equal(users.length, 2)
    for (const user of users) {
      assert.equal(
        'passwordHash' in user,
        false,
        `hash sobreviveu no usuario ${String(user.email)}`,
      )
    }
  })

  it('preserva os campos publicos do usuario', () => {
    const safe = sanitizePersistedState(legacyPayload())
    const [maria] = safe.users as Array<Record<string, unknown>>

    assert.equal(maria.email, 'maria@example.com')
    assert.equal(maria.name, 'Maria')
    assert.equal(maria.role, 'user')
  })

  it('descarta o bloco auth inteiro, inclusive o token', () => {
    const safe = sanitizePersistedState(legacyPayload())
    assert.equal('auth' in safe, false)
    assert.equal(JSON.stringify(safe).includes('fake.jwt.token'), false)
  })

  it('nao preserva a string do hash em nenhum ponto do JSON', () => {
    // Guarda-chuva: se o hash voltar a aparecer sob outro nome ou nivel, o JSON
    // inteiro ainda nao pode conter o valor original.
    const serialized = JSON.stringify(sanitizePersistedState(legacyPayload()))
    assert.equal(serialized.includes('PBKDF2$'), false)
  })

  it('mantem o resto do payload (produtos, storeConfig)', () => {
    const safe = sanitizePersistedState(legacyPayload())
    assert.deepEqual(safe.products, [{ id: 'p1', name: 'Anel Solitario' }])
    assert.deepEqual(safe.storeConfig, { storeName: 'Semi Joias' })
  })

  it('idempotente: rodar duas vezes nao muda nada', () => {
    const once = sanitizePersistedState(legacyPayload())
    const twice = sanitizePersistedState(once)
    assert.deepEqual(twice, once)
  })

  it('merge ignora auth do disco mesmo na versao correta', () => {
    // Este e o cenario que o `migrate` sozinho nao cobre: o zustand so chama
    // `migrate` quando a versao do payload difere. Um payload forjado com
    // `version: 1` e `auth.isAdmin: true` chegaria direto ao merge.
    const current = {
      products: [] as unknown[],
      auth: { user: null, isAdmin: false, loading: true },
    }

    const merged = mergePersistedState(
      { products: [{ id: 'p1' }], auth: { user: { id: 'u2' }, isAdmin: true, loading: false } },
      current,
    )

    assert.equal(merged.auth.isAdmin, false, 'auth do disco nao pode virar autoridade')
    assert.equal(merged.auth.user, null)
    assert.equal(merged.auth.loading, true)
    assert.deepEqual(merged.products, [{ id: 'p1' }], 'o resto do payload ainda hidrata')
  })

  it('merge limpa passwordHash mesmo com payload na versao correta', () => {
    const current = { users: [] as unknown[], auth: { user: null, isAdmin: false, loading: true } }

    const merged = mergePersistedState(
      { users: [{ id: 'u1', email: 'maria@example.com', passwordHash: 'PBKDF2$210000$aaaa$bbbb' }] },
      current,
    )

    assert.equal(JSON.stringify(merged).includes('PBKDF2$'), false)
    assert.equal((merged.users[0] as Record<string, unknown>).email, 'maria@example.com')
  })

  it('sobrevive a payload corrompido sem lancar', () => {
    for (const junk of [null, undefined, 'texto', 42, [1, 2, 3]]) {
      assert.deepEqual(sanitizePersistedState(junk), {})
    }
  })

  it('preserva usuario sem hash (payload ja limpo)', () => {
    const safe = sanitizePersistedState({
      users: [{ id: 'u9', email: 'novo@example.com', role: 'user' }],
    })
    assert.deepEqual(safe.users, [{ id: 'u9', email: 'novo@example.com', role: 'user' }])
  })
})
