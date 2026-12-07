/**
 * Testes da hidratacao e das operacoes de usuarios no store do cliente.
 *
 * O bug original da aba "Usuarios": `users` nascia `[]` e NENHUM endpoint o
 * populava. Aqui fica provado que:
 *
 * 1. `hydrateUsers` preenche a lista a partir de `GET /api/admin/users`.
 * 2. Falha de HTTP/rede NAO apaga a lista atual (nem inventa usuario).
 * 3. `updateUser` grava no servidor ANTES de mexer no estado local; se o
 *    servidor recusa, o estado local nao muda e o erro chega a quem chamou.
 * 4. `deleteUser` apaga no servidor e so entao remove da lista.
 *
 * `fetch` e stubado: o que esta em teste e a CONTRATA do cliente com a API.
 * A persistencia real no banco e provada em `tests/admin-users-api.test.ts`.
 *
 * Execucao: npm run test:auth -- tests/admin-users-store.test.ts
 */
import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'

// ————— Stubs de ambiente antes de importar o store —————
const memoryStorage = () => {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => { map.delete(k) },
    setItem: (k: string, v: string) => { map.set(k, String(v)) },
  }
}

const g = globalThis as Record<string, unknown>
g.localStorage ??= memoryStorage()
g.window ??= { addEventListener: () => {}, removeEventListener: () => {} }

const { useAppStore } = await import('../src/stores/app')

const USER_A = { id: 'u1', name: 'Ana', email: 'ana@exemplo.com', role: 'user' as const, active: true, createdAt: '2026-01-01 00:00:00+00' }
const USER_B = { id: 'u2', name: 'Bia', email: 'bia@exemplo.com', role: 'user' as const, active: false, createdAt: '2026-01-02 00:00:00+00' }

type FetchCall = { url: string; method: string; body?: unknown }

function stubFetch(handler: (call: FetchCall) => Response | Promise<Response>) {
  const previous = globalThis.fetch
  const calls: FetchCall[] = []
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    const call: FetchCall = {
      url: String(input),
      method: (init?.method ?? 'GET').toUpperCase(),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    }
    calls.push(call)
    return handler(call)
  }) as typeof fetch
  return { calls, restore: () => { globalThis.fetch = previous } }
}

afterEach(() => {
  useAppStore.setState({ users: [], usersHydrated: false })
})

describe('hydrateUsers', () => {
  it('preenche a lista a partir da API', async () => {
    const stub = stubFetch(() => Response.json({ data: [USER_A, USER_B] }))
    try {
      await useAppStore.getState().hydrateUsers()
      const state = useAppStore.getState()
      assert.equal(state.users.length, 2)
      assert.equal(state.users[0]!.email, 'ana@exemplo.com')
      assert.equal(state.usersHydrated, true)
      assert.equal(stub.calls[0]!.url, '/api/admin/users')
      assert.equal(stub.calls[0]!.method, 'GET')
    } finally {
      stub.restore()
    }
  })

  it('nao apaga a lista atual quando a API falha', async () => {
    useAppStore.setState({ users: [USER_A] })
    const stub = stubFetch(() => Response.json({ error: { message: 'nope' } }, { status: 500 }))
    try {
      await useAppStore.getState().hydrateUsers()
      const state = useAppStore.getState()
      assert.equal(state.users.length, 1, 'falha da API nao pode apagar a lista')
      assert.equal(state.usersHydrated, true, 'a tela nao pode ficar travada esperando')
    } finally {
      stub.restore()
    }
  })

  it('aceita resposta 200 com lista vazia (banco vazio e banco vazio)', async () => {
    useAppStore.setState({ users: [USER_A] })
    const stub = stubFetch(() => Response.json({ data: [] }))
    try {
      await useAppStore.getState().hydrateUsers()
      assert.deepEqual(useAppStore.getState().users, [])
    } finally {
      stub.restore()
    }
  })
})

describe('updateUser', () => {
  it('grava no servidor e so entao reflete no estado local', async () => {
    useAppStore.setState({ users: [USER_A] })
    const stub = stubFetch(() => Response.json({ data: { ...USER_A, active: false } }))
    try {
      await useAppStore.getState().updateUser('u1', { active: false })
      const call = stub.calls[0]!
      assert.equal(call.url, '/api/admin/users')
      assert.equal(call.method, 'PUT')
      assert.deepEqual(call.body, { id: 'u1', active: false })
      assert.equal(useAppStore.getState().users[0]!.active, false)
    } finally {
      stub.restore()
    }
  })

  it('nao altera o estado local quando o servidor recusa', async () => {
    useAppStore.setState({ users: [USER_A] })
    const stub = stubFetch(() =>
      Response.json({ error: { code: 'forbidden', message: 'Acesso restrito a administradores.' } }, { status: 403 }),
    )
    try {
      await assert.rejects(
        () => useAppStore.getState().updateUser('u1', { active: false }),
        /Acesso restrito/,
      )
      assert.equal(useAppStore.getState().users[0]!.active, true, 'recusa do servidor nao pode virar mudanca local')
    } finally {
      stub.restore()
    }
  })
})

describe('deleteUser', () => {
  it('exclui no servidor e so entao remove da lista', async () => {
    useAppStore.setState({ users: [USER_A, USER_B] })
    const stub = stubFetch(() => Response.json({ data: { id: 'u1' } }))
    try {
      await useAppStore.getState().deleteUser('u1')
      const call = stub.calls[0]!
      assert.equal(call.url, '/api/admin/users?id=u1')
      assert.equal(call.method, 'DELETE')
      assert.deepEqual(useAppStore.getState().users.map(u => u.id), ['u2'])
    } finally {
      stub.restore()
    }
  })

  it('nao remove da lista quando o servidor recusa', async () => {
    useAppStore.setState({ users: [USER_A] })
    const stub = stubFetch(() => Response.json({ error: { message: 'Falha ao excluir usuário.' } }, { status: 500 }))
    try {
      await assert.rejects(() => useAppStore.getState().deleteUser('u1'))
      assert.equal(useAppStore.getState().users.length, 1)
    } finally {
      stub.restore()
    }
  })
})
