/**
 * Regressao do bug "homepage salva no admin nao aparece no site".
 *
 * O dado persistido fica em `store_config.data.homepage`, mas o editor e a home
 * publica leem o `homepage` de TOPO. Estes testes cobrem a ponte:
 *
 * 1. `hydrateStoreConfig` copia o `homepage` vindo da API para o estado de topo.
 * 2. O merge e parcial-safe: payload antigo/curto nao apaga defaults.
 * 3. Sem `homepage` na resposta, o estado local atual e preservado.
 *
 * Nao tocam no banco: `fetch` e stubado. Execucao:
 *   npm run test:auth -- tests/homepage-hydration.test.ts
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

const { useAppStore, mergeHomepageConfig } = await import('../src/stores/app')

const BASELINE_HOMEPAGE = {
  hero: {
    title: '[NOME DA LOJA]',
    subtitle: 'Elegância que acompanha você.',
    ctaPrimary: { text: 'Explorar Coleção', link: '/catalogo' },
    ctaSecondary: { text: 'Ver Novidades', link: '/novidades' },
    image: '',
  },
  sections: [
    { id: 'categories', type: 'categories', title: 'Categorias', enabled: true, order: 1, config: {} },
  ],
  banners: [],
  featuredProductIds: [],
}

function stubStoreConfig(config: unknown) {
  const previous = globalThis.fetch
  const calls: string[] = []
  globalThis.fetch = (async (input: unknown) => {
    calls.push(String(input))
    return Response.json({ config })
  }) as typeof fetch
  return {
    calls,
    restore: () => { globalThis.fetch = previous },
  }
}

afterEach(() => {
  useAppStore.setState({
    homepage: JSON.parse(JSON.stringify(BASELINE_HOMEPAGE)),
    configHydrated: false,
    storeConfig: { name: 'Loja', slogan: '', description: '', whatsapp: '', instagram: '', facebook: '', tiktok: '', email: '', address: '', hours: '', currency: 'BRL', installments: 1 },
  })
})

describe('mergeHomepageConfig', () => {
  it('preenche campos ausentes com os defaults', () => {
    const merged = mergeHomepageConfig({ hero: { title: 'Novo titulo' } })

    assert.equal(merged.hero.title, 'Novo titulo')
    assert.equal(merged.hero.subtitle, BASELINE_HOMEPAGE.hero.subtitle)
    assert.deepEqual(merged.hero.ctaPrimary, BASELINE_HOMEPAGE.hero.ctaPrimary)
    assert.deepEqual(merged.hero.ctaSecondary, BASELINE_HOMEPAGE.hero.ctaSecondary)
    assert.ok(merged.sections.length > 1, 'sections vazio deve cair para os defaults')
  })

  it('preserva hero completo, banners e featuredProductIds do payload', () => {
    const merged = mergeHomepageConfig({
      hero: {
        title: 'Titulo do banco',
        subtitle: 'Subtitulo do banco',
        ctaPrimary: { text: 'Comprar', link: '/catalogo' },
        ctaSecondary: { text: 'Ver', link: '/novidades' },
        image: 'data:image/png;base64,AAAA',
      },
      banners: [
        { id: 'b1', image: 'data:image/png;base64,BBBB', link: '/catalogo', alt: 'Banner', enabled: true, order: 2 },
      ],
      featuredProductIds: ['p1', 42, 'p2'],
    })

    assert.deepEqual(merged.hero, {
      title: 'Titulo do banco',
      subtitle: 'Subtitulo do banco',
      ctaPrimary: { text: 'Comprar', link: '/catalogo' },
      ctaSecondary: { text: 'Ver', link: '/novidades' },
      image: 'data:image/png;base64,AAAA',
    })
    assert.equal(merged.banners.length, 1)
    assert.deepEqual(merged.featuredProductIds, ['p1', 'p2'])
  })

  it('ignora payload invalido e devolve os defaults', () => {
    assert.equal(mergeHomepageConfig(null).hero.title, BASELINE_HOMEPAGE.hero.title)
    assert.equal(mergeHomepageConfig([]).hero.title, BASELINE_HOMEPAGE.hero.title)
  })
})

describe('hydrateStoreConfig', () => {
  it('copia o homepage da API para o estado de topo (editor + home publica)', async () => {
    const stub = stubStoreConfig({
      name: 'Loja Persistida',
      homepage: {
        hero: {
          title: 'Titulo Persistido',
          subtitle: 'Subtitulo Persistido',
          ctaPrimary: { text: 'Comprar agora', link: '/catalogo' },
          ctaSecondary: { text: 'Novidades', link: '/novidades' },
          image: 'data:image/png;base64,AAAA',
        },
        banners: [
          { id: 'b1', image: 'data:image/png;base64,BBBB', link: '/catalogo', alt: 'Banner', enabled: true, order: 1 },
        ],
        featuredProductIds: ['p1'],
      },
    })

    try {
      await useAppStore.getState().hydrateStoreConfig()
    } finally {
      stub.restore()
    }

    const state = useAppStore.getState()
    assert.equal(state.storeConfig.name, 'Loja Persistida')
    assert.equal(state.homepage.hero.title, 'Titulo Persistido')
    assert.equal(state.homepage.hero.subtitle, 'Subtitulo Persistido')
    assert.equal(state.homepage.hero.image, 'data:image/png;base64,AAAA')
    assert.equal(state.homepage.banners.length, 1)
    assert.equal(state.homepage.banners[0].id, 'b1')
    assert.deepEqual(state.homepage.featuredProductIds, ['p1'])
    assert.deepEqual(state.storeConfig.homepage, state.homepage)
  })

  it('nao apaga o homepage local quando a resposta nao traz homepage', async () => {
    const stub = stubStoreConfig({ name: 'Loja Sem Homepage' })

    try {
      await useAppStore.getState().hydrateStoreConfig()
    } finally {
      stub.restore()
    }

    const state = useAppStore.getState()
    assert.equal(state.storeConfig.name, 'Loja Sem Homepage')
    assert.deepEqual(state.homepage, BASELINE_HOMEPAGE)
  })

  it('marca a configuracao como hidratada mesmo se a API falhar', async () => {
    const previous = globalThis.fetch
    globalThis.fetch = (async () => {
      throw new Error('rede fora')
    }) as typeof fetch

    try {
      await useAppStore.getState().hydrateStoreConfig()
    } finally {
      globalThis.fetch = previous
    }

    assert.equal(useAppStore.getState().configHydrated, true)
  })
})
