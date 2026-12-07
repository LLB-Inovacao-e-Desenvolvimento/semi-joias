/**
 * Testes da composicao dinamica da home (`homepage.sections`).
 *
 * O que fica provado aqui:
 *
 * 1. `resolveHomepageLayout` filtra `enabled: false`, ordena por `order`,
 *    ignora `type` desconhecido e sobrevive a payload quebrado.
 * 2. `hero`/`banners` sao blocos de topo: aparecem por padrao, mas uma secao
 *    desses tipos (desabilitada) os remove.
 * 3. Uma secao `products` e parametrizada por `config.source` e `config.limit`.
 * 4. `selectProductsForSource` filtra por origem, respeita o limite e nunca
 *    devolve produto inativo.
 * 5. Redes sociais: placeholder (`[FACEBOOK DA LOJA]`) nao vira link.
 * 6. Newsletter: sem WhatsApp e sem e-mail valido, nao ha canal (a secao
 *    mostra o botao de contato em vez de um formulario que nao entrega nada).
 *
 * Nao tocam no banco: sao funcoes puras. Execucao:
 *   npm run test:auth -- tests/homepage-sections.test.ts
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  resolveHomepageLayout,
  resolveProductsSource,
  resolveProductsLimit,
  resolveProductsSectionConfig,
  selectProductsForSource,
  moveSectionToIndex,
  computeDropIndex,
  PRODUCTS_SOURCES,
  DEFAULT_PRODUCTS_LIMIT,
} from '../src/components/home/homepage-sections'
import {
  resolveSocialLinks,
  resolveNewsletterTarget,
  isPlaceholderValue,
} from '../src/components/home/homepage-content'

/** Produto de teste com o minimo que a selecao usa. */
function product(id: string, flags: Partial<Record<string, boolean>> = {}, createdAt = '2026-01-01 00:00:00+00') {
  return {
    id,
    name: id,
    category: 'joias',
    subcategory: 'anel',
    description: '',
    shortDescription: '',
    richDescription: '',
    benefits: [],
    price: 100,
    images: [],
    thumbnail: '',
    stock: 1,
    sku: id,
    tags: [],
    featured: false,
    new: false,
    bestSeller: false,
    promotion: false,
    active: true,
    createdAt,
    updatedAt: createdAt,
    ...flags,
  } as any
}

describe('resolveHomepageLayout', () => {
  it('mantem os blocos de topo quando nao ha secao hero/banners cadastrada', () => {
    const layout = resolveHomepageLayout([
      { id: 'categories', type: 'categories', title: 'Categorias', enabled: true, order: 1, config: {} },
    ])
    assert.equal(layout.hero, true)
    assert.equal(layout.banners, true)
    assert.equal(layout.body.length, 1)
    assert.equal(layout.body[0]!.id, 'categories')
  })

  it('remove a secao desabilitada do corpo', () => {
    const layout = resolveHomepageLayout([
      { id: 'a', type: 'categories', title: 'A', enabled: true, order: 1, config: {} },
      { id: 'b', type: 'benefits', title: 'B', enabled: false, order: 2, config: {} },
    ])
    assert.deepEqual(layout.body.map(s => s.id), ['a'])
  })

  it('ordena pelo campo order, nao pela posicao na lista', () => {
    const layout = resolveHomepageLayout([
      { id: 'terceira', type: 'benefits', title: 'C', enabled: true, order: 3, config: {} },
      { id: 'primeira', type: 'categories', title: 'A', enabled: true, order: 1, config: {} },
      { id: 'segunda', type: 'social', title: 'B', enabled: true, order: 2, config: {} },
    ])
    assert.deepEqual(layout.body.map(s => s.id), ['primeira', 'segunda', 'terceira'])
  })

  it('ignora type desconhecido sem quebrar a composicao', () => {
    const layout = resolveHomepageLayout([
      { id: 'x', type: 'seccao-que-nao-existe', title: 'X', enabled: true, order: 1, config: {} },
      { id: 'a', type: 'categories', title: 'A', enabled: true, order: 2, config: {} },
    ])
    assert.deepEqual(layout.body.map(s => s.id), ['a'])
  })

  it('trata payload invalido como home sem corpo', () => {
    for (const payload of [null, undefined, 'texto', 42, []]) {
      const layout = resolveHomepageLayout(payload)
      assert.equal(layout.hero, true)
      assert.equal(layout.banners, true)
      assert.deepEqual(layout.body, [])
    }
  })

  it('uma secao hero/banners desabilitada remove o bloco de topo', () => {
    const layout = resolveHomepageLayout([
      { id: 'hero', type: 'hero', title: 'Hero', enabled: false, order: 1, config: {} },
      { id: 'banners', type: 'banners', title: 'Banners', enabled: true, order: 2, config: {} },
    ])
    assert.equal(layout.hero, false)
    assert.equal(layout.banners, true)
    assert.deepEqual(layout.body, [])
  })

  it('mantem o config da secao e apara o titulo', () => {
    const layout = resolveHomepageLayout([
      { id: 'featured', type: 'products', title: '  Em Destaque  ', enabled: true, order: 1, config: { source: 'featured', limit: 4 } },
    ])
    assert.equal(layout.body[0]!.title, 'Em Destaque')
    assert.deepEqual(layout.body[0]!.config, { source: 'featured', limit: 4 })
  })
})

describe('config da secao de produtos', () => {
  it('aceita apenas as origens conhecidas', () => {
    assert.deepEqual([...PRODUCTS_SOURCES], ['featured', 'bestseller', 'new', 'promotion'])
    assert.equal(resolveProductsSource('bestseller'), 'bestseller')
    assert.equal(resolveProductsSource('qualquer-coisa'), 'featured')
    assert.equal(resolveProductsSource(undefined), 'featured')
  })

  it('limita a quantidade entre 1 e 24', () => {
    assert.equal(resolveProductsLimit(4), 4)
    assert.equal(resolveProductsLimit(0), 1)
    assert.equal(resolveProductsLimit(999), 24)
    assert.equal(resolveProductsLimit('6'), 6)
    assert.equal(resolveProductsLimit('abc'), DEFAULT_PRODUCTS_LIMIT)
    assert.equal(resolveProductsLimit(undefined), DEFAULT_PRODUCTS_LIMIT)
  })

  it('le source e limit do config cru', () => {
    assert.deepEqual(resolveProductsSectionConfig({ source: 'new', limit: 3 }), { source: 'new', limit: 3 })
    assert.deepEqual(resolveProductsSectionConfig(undefined), { source: 'featured', limit: DEFAULT_PRODUCTS_LIMIT })
    assert.deepEqual(resolveProductsSectionConfig('lixo'), { source: 'featured', limit: DEFAULT_PRODUCTS_LIMIT })
  })
})

describe('selectProductsForSource', () => {
  const catalogo = [
    product('destaque', { featured: true }),
    product('vendido', { bestSeller: true }),
    product('novo', { new: true }, '2026-05-01 00:00:00+00'),
    product('promo', { promotion: true }),
    product('comum'),
    product('inativo', { featured: true }, '2026-06-01 00:00:00+00'),
  ]
  const semInativo = catalogo.map(p => (p.id === 'inativo' ? { ...p, active: false } : p))

  it('seleciona por origem', () => {
    assert.deepEqual(selectProductsForSource(semInativo, 'featured', 10).map(p => p.id), ['destaque'])
    assert.deepEqual(selectProductsForSource(semInativo, 'bestseller', 10).map(p => p.id), ['vendido'])
    assert.deepEqual(selectProductsForSource(semInativo, 'promotion', 10).map(p => p.id), ['promo'])
    assert.deepEqual(selectProductsForSource(semInativo, 'new', 10).map(p => p.id), ['novo'])
  })

  it('nunca devolve produto inativo', () => {
    const ativos = selectProductsForSource(semInativo, 'featured', 10)
    assert.ok(ativos.every(p => p.active !== false))
    assert.ok(!ativos.some(p => p.id === 'inativo'))
  })

  it('respeita o limite', () => {
    const muitos = [
      product('a', { featured: true }),
      product('b', { featured: true }),
      product('c', { featured: true }),
    ]
    assert.equal(selectProductsForSource(muitos, 'featured', 2).length, 2)
  })

  it('novidades: sem a flag, usa os mais recentes por createdAt', () => {
    const semNovidade = [product('velho', {}, '2026-01-01 00:00:00+00'), product('recente', {}, '2026-09-01 00:00:00+00')]
    assert.deepEqual(selectProductsForSource(semNovidade, 'new', 10).map(p => p.id), ['recente', 'velho'])
  })

  it('lista inexistente devolve lista vazia', () => {
    assert.deepEqual(selectProductsForSource(undefined, 'featured', 8), [])
    assert.deepEqual(selectProductsForSource([], 'featured', 8), [])
  })
})

describe('redes sociais', () => {
  it('descarta placeholders e campos vazios', () => {
    const links = resolveSocialLinks({
      instagram: '@ivonemourasemijoias',
      facebook: '[FACEBOOK DA LOJA]',
      tiktok: '',
      whatsapp: '14997241025',
    })
    assert.deepEqual(links.map(l => l.network), ['instagram', 'whatsapp'])
  })

  it('normaliza o usuario do instagram', () => {
    const [link] = resolveSocialLinks({ instagram: '@ivonemourasemijoias' })
    assert.equal(link!.href, 'https://instagram.com/ivonemourasemijoias')
  })

  it('aceita URL completa como esta', () => {
    const [link] = resolveSocialLinks({ instagram: 'https://instagram.com/loja' })
    assert.equal(link!.href, 'https://instagram.com/loja')
  })

  it('so entra no WhatsApp com numero suficiente', () => {
    assert.equal(resolveSocialLinks({ whatsapp: '123' }).length, 0)
    assert.equal(resolveSocialLinks({ whatsapp: '14997241025' })[0]!.href, 'https://wa.me/14997241025')
  })

  it('reconhece placeholder entre colchetes', () => {
    assert.equal(isPlaceholderValue('[FACEBOOK DA LOJA]'), true)
    assert.equal(isPlaceholderValue('   '), true)
    assert.equal(isPlaceholderValue('@loja'), false)
  })
})

describe('newsletter', () => {
  it('prefere o WhatsApp quando existe', () => {
    const target = resolveNewsletterTarget({ whatsapp: '14997241025', email: 'loja@exemplo.com' })
    assert.equal(target.kind, 'whatsapp')
    assert.equal(target.href, 'https://wa.me/14997241025')
    assert.equal(target.contact, '14997241025')
  })

  it('usa e-mail quando nao ha WhatsApp', () => {
    const target = resolveNewsletterTarget({ whatsapp: '', email: 'loja@exemplo.com' })
    assert.equal(target.kind, 'email')
    assert.equal(target.href, 'mailto:loja@exemplo.com')
  })

  it('nao usa e-mail placeholder', () => {
    assert.equal(resolveNewsletterTarget({ email: '[EMAIL]' }).kind, 'none')
    assert.equal(resolveNewsletterTarget({ email: 'nao-e-email' }).kind, 'none')
    assert.equal(resolveNewsletterTarget({}).kind, 'none')
  })
})

/* ────────────────────────────────────────────────────────────────────────────
 * Reordenacao por arraste (editor da homepage)
 * ──────────────────────────────────────────────────────────────────────────── */

describe('moveSectionToIndex', () => {
  it('move a secao para o inicio', () => {
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'c', 0),
      ['c', 'a', 'b'],
    )
  })

  it('move a secao para o fim', () => {
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'a', 2),
      ['b', 'c', 'a'],
    )
  })

  it('move a secao para o meio', () => {
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'a', 1),
      ['b', 'a', 'c'],
    )
  })

  it('soltar no mesmo lugar nao muda nada', () => {
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'b', 1),
      ['a', 'b', 'c'],
    )
  })

  it('id desconhecido devolve a lista intacta', () => {
    assert.deepEqual(moveSectionToIndex(['a', 'b'], 'zzz', 0), ['a', 'b'])
  })

  it('ignora indice fora da faixa', () => {
    assert.deepEqual(moveSectionToIndex(['a', 'b'], 'a', 99), ['b', 'a'])
    assert.deepEqual(moveSectionToIndex(['a', 'b'], 'a', -5), ['a', 'b'])
  })
})

describe('computeDropIndex', () => {
  /** Tres linhas de 100px: a(0..100), b(100..200), c(200..300). */
  const rows = [
    { id: 'a', top: 0, height: 100 },
    { id: 'b', top: 100, height: 100 },
    { id: 'c', top: 200, height: 100 },
  ]

  it('o indice e a posicao na lista SEM a secao arrastada', () => {
    // `a` arrastada: com `a` removida, `b` e o indice 0 e `c` o indice 1.
    assert.equal(computeDropIndex(rows, ['a', 'b', 'c'], 'a', 110), 0)
    assert.equal(computeDropIndex(rows, ['a', 'b', 'c'], 'a', 160), 1)
    assert.equal(computeDropIndex(rows, ['a', 'b', 'c'], 'a', 999), 2)
  })

  it('enquanto o ponteiro nao passa do meio da linha vizinha, nada muda', () => {
    // Ponteiro no topo de `b` (meio = 150): `a` continua antes de `b`.
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'a', computeDropIndex(rows, ['a', 'b', 'c'], 'a', 110)),
      ['a', 'b', 'c'],
    )
  })

  it('passado o meio da linha vizinha, a secao troca de lugar', () => {
    // Ponteiro depois do meio de `b` (150): `a` passa a ficar depois de `b`.
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'a', computeDropIndex(rows, ['a', 'b', 'c'], 'a', 160)),
      ['b', 'a', 'c'],
    )
  })

  it('ponteiro no fim da lista vai para o fim', () => {
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'a', computeDropIndex(rows, ['a', 'b', 'c'], 'a', 999)),
      ['b', 'c', 'a'],
    )
  })

  it('arrastar para cima insere no inicio', () => {
    assert.equal(computeDropIndex(rows, ['a', 'b', 'c'], 'c', 5), 0)
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'c', computeDropIndex(rows, ['a', 'b', 'c'], 'c', 5)),
      ['c', 'a', 'b'],
    )
  })

  it('soltar sobre a propria secao mantem a posicao atual', () => {
    assert.equal(computeDropIndex(rows, ['a', 'b', 'c'], 'b', 120), 1)
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'b', computeDropIndex(rows, ['a', 'b', 'c'], 'b', 120)),
      ['a', 'b', 'c'],
    )
  })

  it('arrastar para baixo troca com o vizinho seguinte', () => {
    // `a` arrastada ate depois do meio de `b`.
    assert.deepEqual(
      moveSectionToIndex(['a', 'b', 'c'], 'a', computeDropIndex(rows, ['a', 'b', 'c'], 'a', 180)),
      ['b', 'a', 'c'],
    )
  })

  it('lista vazia ou sem a secao arrastada nao quebra', () => {
    assert.equal(computeDropIndex([], [], 'a', 100), 0)
    const indice = computeDropIndex(rows, ['a', 'b'], 'zzz', 100)
    assert.ok(indice >= 0 && indice <= 2, `indice fora da faixa: ${indice}`)
    assert.deepEqual(moveSectionToIndex(['a', 'b'], 'zzz', indice), ['a', 'b'])
  })
})
