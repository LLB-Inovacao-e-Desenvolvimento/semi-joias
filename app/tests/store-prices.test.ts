/**
 * Testes do store do admin (Teste F na parte de "rollback" e a correcao do
 * fluxo otimista).
 *
 * Nao tocam no banco: `fetch` e stubado e as respostas sao controladas.
 * O que importa aqui e a ORDEM e a FONTE da verdade do estado:
 *
 * - `updateProduct` so pode alterar o estado local DEPOIS do PUT 2xx, e com
 *   o objeto que o servidor retornou — nunca com o que o formulario enviou.
 * - Em falha do servidor, o estado local nao pode mudar (a versao anterior
 *   reaplicava o novo preco no catch: o painel mostrava sucesso visual mesmo
 *   com o PUT falhando).
 * - `addProduct` adota o id gerado pelo servidor (antes havia dois ids: o do
 *   cliente e o do banco; edicoes seguintes miravam o id que nao existia).
 * - `deleteProduct` so remove do estado apos o DELETE confirmar.
 *
 * Execucao: `npm run test:store` (nao precisa de DATABASE_URL).
 */
import assert from 'node:assert/strict'
import { afterEach, before, describe, it } from 'node:test'

// ————— Stubs de ambiente (Node nao tem DOM; o store usa zustand/persist) —————
function installStub<K extends string>(key: K, value: unknown): void {
  const g = globalThis as Record<string, unknown>
  if (g[key] === undefined) g[key] = value
}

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

const windowStub = {
  addEventListener: () => {},
  removeEventListener: () => {},
}

installStub('localStorage', memoryStorage())
installStub('window', windowStub)

// Import DINAMICO: so depois dos stubs — o modulo cria o store com persist
// (que toca localStorage) e assina eventos (que tocam window) na carga.
const { useAppStore } = await import('../src/stores/app')

type ProductLike = {
  id: string
  price: number
  name: string
  slug: string
  updatedAt: string
}

function productFixture(overrides: Partial<ProductLike> = {}): ProductLike {
  return {
    id: 'p1',
    price: 100,
    name: 'Produto Fixture',
    slug: 'produto-fixture',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  }
}

/** Troca o fetch global por um controlado; devolve o log de chamadas. */
function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const previous = globalThis.fetch
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, init })
    return handler(url, init)
  }) as typeof fetch
  return {
    calls,
    restore: () => { globalThis.fetch = previous },
  }
}

afterEach(() => {
  useAppStore.setState({ products: [] })
})

before(() => {
  useAppStore.setState({ products: [productFixture() as never] })
})

describe('updateProduct — servidor primeiro, estado depois', () => {
  it('aplica ao estado EXATAMENTE o que o servidor persistiu', async () => {
    useAppStore.setState({ products: [productFixture() as never] })
    const server = stubFetch((url, init) => {
      assert.equal(url, '/api/admin/products?id=p1')
      assert.equal(init?.method, 'PUT')
      const body = JSON.parse(String(init?.body))
      assert.equal(body.price, 149.9)
      // O servidor converte/regrava e devolve o produto oficial.
      return Response.json({ data: productFixture({ price: 149.9, name: 'Nome Oficial' }) })
    })
    try {
      await useAppStore.getState().updateProduct('p1', { price: 149.9 } as never)
      const p = useAppStore.getState().products.find((x) => x.id === 'p1')
      assert.equal(p?.price, 149.9)
      assert.equal(p?.name, 'Nome Oficial')
      assert.equal(server.calls.length, 1)
    } finally {
      server.restore()
    }
  })

  it('em falha do servidor, NAO altera o estado local e propaga o erro', async () => {
    useAppStore.setState({ products: [productFixture() as never] })
    const server = stubFetch(() =>
      Response.json({ error: { code: 'update_failed', message: 'Falha ao atualizar produto.' } }, { status: 500 }),
    )
    try {
      await assert.rejects(
        () => useAppStore.getState().updateProduct('p1', { price: 999 } as never),
        /Falha ao atualizar produto/,
      )
      // O preco antigo permanece (antes, o catch REAPLICAVA o preco novo).
      const p = useAppStore.getState().products.find((x) => x.id === 'p1')
      assert.equal(p?.price, 100)
    } finally {
      server.restore()
    }
  })

  it('em 404 propaga a mensagem da API', async () => {
    useAppStore.setState({ products: [productFixture() as never] })
    const server = stubFetch(() =>
      Response.json({ error: { code: 'product_not_found', message: 'Produto nao encontrado.' } }, { status: 404 }),
    )
    try {
      await assert.rejects(
        () => useAppStore.getState().updateProduct('p1', { price: 999 } as never),
        /Produto nao encontrado/,
      )
    } finally {
      server.restore()
    }
  })
})

describe('addProduct — id do servidor, nao do cliente', () => {
  it('adota o produto retornado pelo POST', async () => {
    const server = stubFetch((url, init) => {
      assert.equal(url, '/api/admin/products')
      assert.equal(init?.method, 'POST')
      return Response.json({ data: productFixture({ id: 'srv_123', price: 10.5 }) }, { status: 201 })
    })
    try {
      const created = await useAppStore.getState().addProduct({ price: 10.5, name: 'Novo' } as never)
      assert.equal(created.id, 'srv_123')
      assert.ok(useAppStore.getState().products.some((p) => p.id === 'srv_123'))
    } finally {
      server.restore()
    }
  })

  it('em falha do POST, nada entra no estado', async () => {
    const server = stubFetch(() =>
      Response.json({ error: { code: 'insert_failed' } }, { status: 500 }),
    )
    try {
      const before2 = useAppStore.getState().products.length
      await assert.rejects(() => useAppStore.getState().addProduct({ price: 10 } as never))
      assert.equal(useAppStore.getState().products.length, before2)
    } finally {
      server.restore()
    }
  })
})

describe('deleteProduct — so remove depois da confirmacao', () => {
  it('DELETE 2xx remove do estado', async () => {
    useAppStore.setState({ products: [productFixture() as never] })
    const server = stubFetch(() => Response.json({ data: { id: 'p1' } }))
    try {
      await useAppStore.getState().deleteProduct('p1')
      assert.equal(useAppStore.getState().products.length, 0)
    } finally {
      server.restore()
    }
  })

  it('DELETE com erro mantem o produto no estado', async () => {
    useAppStore.setState({ products: [productFixture() as never] })
    const server = stubFetch(() =>
      Response.json({ error: { code: 'product_not_found', message: 'Produto nao encontrado.' } }, { status: 404 }),
    )
    try {
      await assert.rejects(() => useAppStore.getState().deleteProduct('p1'), /nao encontrado/i)
      assert.equal(useAppStore.getState().products.length, 1)
    } finally {
      server.restore()
    }
  })
})
