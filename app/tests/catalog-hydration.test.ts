/**
 * Testes da fonte de verdade do catalogo (secao 1 e 4 da revisao final).
 *
 * Cobrem a matriz de comportamento de `hydrateCatalog` EM MODO PRODUCAO
 * (no bundle de teste `import.meta.env` nao existe, entao `IS_DEV` e falso —
 * exatamente o cenario de producao):
 *
 * 1. Boot sem nada persistido NAO injeta o catalogo mock.
 * 2. API 200 com [] (banco vazio) esvazia a loja — nunca reintroduz mock.
 * 3. API 200 com dados validos substitui o estado inteiro.
 * 4. Erro HTTP mantem o catalogo atual (stale-while-error, nunca inventado).
 * 5. JSON invalido / payload sem `data` idem.
 * 6. Falha de rede idem (e nao rejeita).
 * 7. Corrida: resposta ANTIGA resolvendo depois da nova NAO regride preco.
 * 8. resetToDefaults em producao nao restaura mock; reidrata da API.
 *
 * Execucao: `npm run test:auth -- tests/catalog-hydration.test.ts`
 * (nao toca no banco; `fetch` e controlado por stub.)
 */
import assert from 'node:assert/strict'
import { afterEach, before, describe, it } from 'node:test'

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

type ProductLike = { id: string; price: number; name: string; slug: string }

function catalogResponse(products: ProductLike[], status = 200): Response {
  return Response.json({ data: products }, { status })
}

/** fetch controlado: responde por rota; chamadas ficam registradas. */
function stubFetch(handlers: Record<string, () => Response | Promise<Response>>) {
  const calls: string[] = []
  const previous = globalThis.fetch
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input)
    calls.push(url)
    const handler = handlers[url]
    if (!handler) return Response.json({ error: 'not-stubbed' }, { status: 500 })
    return handler()
  }) as typeof fetch
  return {
    calls,
    restore: () => { globalThis.fetch = previous },
  }
}

const P_NEW: ProductLike = { id: 'pN', price: 149.9, name: 'Novo', slug: 'novo' }
const P_OLD: ProductLike = { id: 'pO', price: 1, name: 'Antigo', slug: 'antigo' }

afterEach(() => {
  useAppStore.setState({ products: [] })
})

describe('boot em producao', () => {
  it('sem storage e sem API, NAO injeta o catalogo mock', () => {
    // Se o mock (18 produtos de src/data/products.ts) tivesse sido
    // reidratado, products nao estaria vazio aqui.
    assert.deepEqual(useAppStore.getState().products, [])
  })
})

describe('hydrateCatalog — matriz de cenarios', () => {
  it('200 com [] (banco vazio) esvazia a loja em vez de manter mock', async () => {
    useAppStore.setState({ products: [P_OLD as never] })
    const net = stubFetch({ '/api/products': () => catalogResponse([]) })
    try {
      await useAppStore.getState().hydrateCatalog()
      assert.deepEqual(useAppStore.getState().products, [])
    } finally {
      net.restore()
    }
  })

  it('200 com dados substitui o estado inteiro', async () => {
    useAppStore.setState({ products: [P_OLD as never] })
    const net = stubFetch({ '/api/products': () => catalogResponse([P_NEW]) })
    try {
      await useAppStore.getState().hydrateCatalog()
      const products = useAppStore.getState().products
      assert.equal(products.length, 1)
      assert.equal(products[0]?.id, 'pN')
      assert.equal(products[0]?.price, 149.9)
    } finally {
      net.restore()
    }
  })

  it('erro HTTP mantem o catalogo atual', async () => {
    useAppStore.setState({ products: [P_NEW as never] })
    const net = stubFetch({ '/api/products': () => catalogResponse([], 500) })
    try {
      await useAppStore.getState().hydrateCatalog()
      assert.equal(useAppStore.getState().products[0]?.id, 'pN')
    } finally {
      net.restore()
    }
  })

  it('payload invalido mantem o catalogo atual', async () => {
    useAppStore.setState({ products: [P_NEW as never] })
    const net = stubFetch({ '/api/products': () => Response.json({ nope: true }) })
    try {
      await useAppStore.getState().hydrateCatalog()
      assert.equal(useAppStore.getState().products[0]?.id, 'pN')
    } finally {
      net.restore()
    }
  })

  it('falha de rede mantem o catalogo atual e nao rejeita', async () => {
    useAppStore.setState({ products: [P_NEW as never] })
    const net = stubFetch({ '/api/products': () => Promise.reject(new Error('ECONNREFUSED')) })
    try {
      await useAppStore.getState().hydrateCatalog()
      assert.equal(useAppStore.getState().products[0]?.id, 'pN')
    } finally {
      net.restore()
    }
  })

  it('resposta antiga que resolve por ultimo NAO sobrescreve a mais nova', async () => {
    // Dois hydrates concorrentes: o primeiro e lento, o segundo rapido.
    let resolveSlow!: (r: Response) => void
    const slowPromise = new Promise<Response>((res) => { resolveSlow = res })
    let call = 0
    const net = stubFetch({
      '/api/products': () => {
        call++
        return call === 1 ? slowPromise : Promise.resolve(catalogResponse([P_NEW]))
      },
    })
    try {
      const first = useAppStore.getState().hydrateCatalog()
      const second = useAppStore.getState().hydrateCatalog()
      await second // o rapido aplica o catalogo novo
      resolveSlow(catalogResponse([P_OLD])) // o antigo resolve DEPOIS
      await first
      const products = useAppStore.getState().products
      assert.equal(products.length, 1)
      assert.equal(products[0]?.id, 'pN', 'resposta antiga deve ser descartada')
      assert.equal(products[0]?.price, 149.9)
    } finally {
      net.restore()
    }
  })
})

describe('resetToDefaults em producao', () => {
  it('nao restaura o mock: limpa e reidrata da API', async () => {
    const net = stubFetch({ '/api/products': () => catalogResponse([P_NEW]) })
    try {
      useAppStore.getState().resetToDefaults()
      await Promise.resolve() // deixa o hydrateCatalog interno disparar
      await Promise.resolve()
      // Espera a hidratacao assincrona concluir
      for (let i = 0; i < 20 && useAppStore.getState().products.length === 0; i++) {
        await new Promise((r) => setTimeout(r, 5))
      }
      const products = useAppStore.getState().products
      assert.equal(products.length, 1)
      assert.equal(products[0]?.id, 'pN', 'o reset deve terminar com o catalogo da API')
      assert.ok(net.calls.includes('/api/products'))
    } finally {
      net.restore()
    }
  })
})
