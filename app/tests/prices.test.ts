/**
 * Testes do fluxo de PRECO (Testes A, B, E e F do relatorio de auditoria).
 *
 * Rodam contra o Neon real (`DATABASE_URL`), mesmo padrao de
 * `tests/auth.test.ts`: os recursos de teste (categoria `tst-cat-*`,
 * produto `tst_prod_*`, usuario `tst_*`) sao criados no `before` e apagados
 * no `after`. O banco fica como estava.
 *
 * Por que contra o banco real e nao contra mock: o bug original era
 * exatamente um mock silencioso respondendo pelo banco. So a round-trip
 * gravacao -> leitura prova que o preco novo sai do outro lado.
 *
 * Execucao: `npm run test:prices`
 *
 * O que cada teste prova:
 * - E: a conversao reais<->centavos e exata, ou falha explicitamente.
 * - A: PUT persiste (leitura direta no banco confere o centavo exato).
 * - B: o GET publico devolve o preco em reais e reflete a alteracao do
 *      admin; produto inativo nunca aparece na loja.
 * - F: ausencia de sessao admin -> 403; id inexistente -> 404; preco
 *      invalido -> 400; update parcial nao sobrescreve campos omissos.
 */
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { eq } from 'drizzle-orm'
import { getDb } from '../server/db/index'
import { readDatabaseUrl } from '../server/env'
import { products, categories, productImages, users } from '../src/db/schema'
import { hashPassword } from '../server/auth/password'
import { createSession, newId } from '../server/auth/session'
import { SESSION_COOKIE_NAME } from '../server/auth/cookie'
import { reaisToCents, centsToReais, MoneyError } from '../server/lib/money'
import { toPublicProduct } from '../server/lib/products'
import { PUT as adminPut, POST as adminPost, DELETE as adminDelete } from '../server/api/admin/products'
import { GET as publicGet } from '../server/api/products'

readDatabaseUrl()
const db = getDb()

// ---------------------------------------------------------------------------
// Fixture: categoria + produto + admin exclusivos desta execucao
// ---------------------------------------------------------------------------

const runId = Date.now().toString(36)
const catId = `tst-cat-${runId}`
const productId = `tst_prod_${runId}`
const adminEmail = `tst-admin-${runId}@exemplo.com`
let adminUserId = ''
let adminCookie = ''
let userCookie = ''

async function createSessionCookie(userId: string): Promise<string> {
  const { token } = await createSession(userId, { userAgent: 'prices.test', ip: '127.0.0.1' })
  return `${SESSION_COOKIE_NAME}=${token}`
}

async function createUser(role: 'user' | 'admin', email: string): Promise<string> {
  const id = newId('tst')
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
  return id
}

async function insertTestProduct(priceCents: number): Promise<void> {
  const now = new Date().toISOString()
  await db.insert(products).values({
    id: productId,
    name: 'ZZZ Produto de Teste (apagar)',
    slug: `zzz-teste-${runId}`,
    categoryId: catId,
    subcategory: null,
    shortDescription: 'produto de teste automatizado',
    richDescription: null,
    price: priceCents,
    compareAtPrice: null,
    discount: null,
    stock: 3,
    sku: `TST-${runId}`,
    tags: [],
    featured: false,
    new: false,
    bestSeller: false,
    promotion: false,
    badge: null,
    color: null,
    size: null,
    weight: null,
    benefits: [],
    details: null,
    kit: null,
    isCustom: false,
    active: false, // invisivel na loja publica em todos os testes, salvo B2
    createdAt: now,
    updatedAt: now,
  })
}

function adminRequest(path: string, init?: RequestInit): Request {
  return new Request(`https://loja.exemplo.com${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', cookie: adminCookie, ...init?.headers },
  })
}

before(async () => {
  await db.insert(categories).values({
    id: catId,
    name: 'Categoria de Teste',
    slug: `tst-cat-${runId}`,
    description: null,
    image: null,
    order: 999,
    featured: false,
    active: true,
  })
  await insertTestProduct(10000) // R$ 100,00
  adminUserId = await createUser('admin', adminEmail)
  adminCookie = await createSessionCookie(adminUserId)
  const plainUserId = await createUser('user', `tst-user-${runId}@exemplo.com`)
  userCookie = await createSessionCookie(plainUserId)
  createdUserIds.push(adminUserId, plainUserId)
})

const createdUserIds: string[] = []

after(async () => {
  await db.delete(productImages).where(eq(productImages.productId, productId))
  await db.delete(products).where(eq(products.id, productId))
  await db.delete(categories).where(eq(categories.id, catId))
  for (const id of createdUserIds) {
    await db.delete(users).where(eq(users.id, id)) // cascade apaga sessoes
  }
})

// ---------------------------------------------------------------------------
// Teste E — integridade monetaria (conversao na borda)
// ---------------------------------------------------------------------------

describe('E — conversao monetaria (server/lib/money)', () => {
  it('converte reais para centavos com exatidao', () => {
    assert.equal(reaisToCents(149.9), 14990)
    assert.equal(reaisToCents(100), 10000)
    assert.equal(reaisToCents(0.01), 1)
    assert.equal(reaisToCents(0), 0)
    assert.equal(reaisToCents(2890), 289000)
    assert.equal(reaisToCents(139.99), 13999)
  })

  it('converte centavos para reais sem erro de ponto flutuante visivel', () => {
    assert.equal(centsToReais(14990), 149.9)
    assert.equal(centsToReais(10000), 100)
    assert.equal(centsToReais(1), 0.01)
    assert.equal(centsToReais(0), 0)
  })

  it('ida e volta e estavel', () => {
    for (const reais of [0.01, 0.1, 19.9, 149.9, 499.95, 2890, 999999.99]) {
      assert.equal(centsToReais(reaisToCents(reais)), Math.round(reais * 100) / 100)
    }
  })

  it('rejeita valores invalidos com MoneyError', () => {
    assert.throws(() => reaisToCents(NaN), MoneyError)
    assert.throws(() => reaisToCents(Infinity), MoneyError)
    assert.throws(() => reaisToCents(-1), MoneyError)
    assert.throws(() => reaisToCents(10_000_000), MoneyError)
    assert.throws(() => centsToReais(1.5), MoneyError)
    assert.throws(() => centsToReais(NaN), MoneyError)
  })

  it('toPublicProduct emite reais no contrato publico', () => {
    const pub = toPublicProduct(
      {
        id: 'x',
        name: 'x',
        slug: 'x',
        shortDescription: null,
        richDescription: null,
        price: 14990,
        compareAtPrice: 18990,
        discount: 21,
        stock: 1,
        sku: null,
        tags: [],
        featured: false,
        new: false,
        bestSeller: false,
        promotion: false,
        badge: null,
        color: null,
        size: null,
        weight: null,
        benefits: [],
        details: null,
        kit: null,
        isCustom: false,
        active: true,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        categoryId: 'joias',
        subcategory: null,
      },
      ['https://img/1'],
    )
    assert.equal(pub.price, 149.9)
    assert.equal(pub.compareAtPrice, 189.9)
    assert.equal(pub.thumbnail, 'https://img/1')
  })
})

// ---------------------------------------------------------------------------
// Teste A — persistencia: admin altera, banco confere
// ---------------------------------------------------------------------------

describe('A — persistencia do preco via PUT /api/admin/products', () => {
  it('grava 149.90 reais como 14990 centavos e responde o produto em reais', async () => {
    const res = await adminPut(
      adminRequest(`/api/admin/products?id=${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ price: 149.9 }),
      }),
    )
    assert.equal(res.status, 200)
    const body = (await res.json()) as { data: { id: string; price: number } }
    assert.equal(body.data.id, productId)
    assert.equal(body.data.price, 149.9, 'resposta deve estar em reais (contrato publico)')

    // Leitura DIRETA no banco: prova de persistencia, nao de serializacao.
    const rows = await db.select().from(products).where(eq(products.id, productId))
    assert.equal(rows.length, 1)
    assert.equal(rows[0].price, 14990, 'banco deve guardar centavos inteiros')
    assert.equal(Number.isInteger(rows[0].price), true)
  })

  it('segundo update sobrescreve o primeiro (sem residuo)', async () => {
    await adminPut(
      adminRequest(`/api/admin/products?id=${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ price: 100 }),
      }),
    )
    const rows = await db.select().from(products).where(eq(products.id, productId))
    assert.equal(rows[0].price, 10000)
  })

  it('update parcial nao apaga outros campos', async () => {
    const res = await adminPut(
      adminRequest(`/api/admin/products?id=${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ price: 77.5 }),
      }),
    )
    assert.equal(res.status, 200)
    const rows = await db.select().from(products).where(eq(products.id, productId))
    assert.equal(rows[0].price, 7750)
    assert.equal(rows[0].name, 'ZZZ Produto de Teste (apagar)')
    assert.equal(rows[0].stock, 3)
    assert.equal(rows[0].sku, `TST-${runId}`)
  })

  it('compareAtPrice tambem e convertido para centavos', async () => {
    const res = await adminPut(
      adminRequest(`/api/admin/products?id=${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ compareAtPrice: 99.9 }),
      }),
    )
    assert.equal(res.status, 200)
    const rows = await db.select().from(products).where(eq(products.id, productId))
    assert.equal(rows[0].compareAtPrice, 9990)
    const body = (await res.json()) as { data: { compareAtPrice: number } }
    assert.equal(body.data.compareAtPrice, 99.9)
  })
})

// ---------------------------------------------------------------------------
// Teste B — API publica reflete a alteracao administrativa
// ---------------------------------------------------------------------------

describe('B — GET /api/products (loja publica)', () => {
  it('converte centavos do banco para reais (produto real do seed)', async () => {
    const res = await publicGet()
    assert.equal(res.status, 200)
    const body = (await res.json()) as { data: Array<{ id: string; price: number; compareAtPrice?: number }> }
    const p003 = body.data.find((p) => p.id === 'p003')
    assert.ok(p003, 'produto p003 do seed deveria existir')
    assert.equal(p003.price, 149.9, '14990 centavos -> 149.9 reais')
    assert.equal(p003.compareAtPrice, 189.9)
    assert.equal(res.headers.get('cache-control'), 'no-store')
  })

  it('produto inativo NAO aparece na loja', async () => {
    await db.update(products).set({ active: false }).where(eq(products.id, productId))
    const res = await publicGet()
    const body = (await res.json()) as { data: Array<{ id: string }> }
    assert.equal(body.data.some((p) => p.id === productId), false)
  })

  it('apos PUT admin, o GET publico exibe o preco NOVO (fluxo completo)', async () => {
    // Ativa o produto de teste apenas durante a verificacao; o finally o
    // desativa antes do after apagar. Nome "ZZZ ... (apagar)" e preco de
    // teste ficam visiveis na loja por uma fracao de segundo.
    await adminPut(
      adminRequest(`/api/admin/products?id=${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ price: 123.45, active: true }),
      }),
    )
    try {
      const res = await publicGet()
      const body = (await res.json()) as { data: Array<{ id: string; price: number }> }
      const mine = body.data.find((p) => p.id === productId)
      assert.ok(mine, 'produto ativo deve aparecer no GET publico')
      assert.equal(mine.price, 123.45, 'a loja publica deve refletir o preco recem-gravado')

      // novas "sessoes" (nova chamada, sem estado) veem o mesmo valor
      const res2 = await publicGet()
      const body2 = (await res2.json()) as { data: Array<{ id: string; price: number }> }
      assert.equal(body2.data.find((p) => p.id === productId)?.price, 123.45)
    } finally {
      await db.update(products).set({ active: false }).where(eq(products.id, productId))
    }
  })
})

// ---------------------------------------------------------------------------
// Teste F — erros e seguranca
// ---------------------------------------------------------------------------

describe('F — erros e autorizacao', () => {
  it('PUT sem sessao admin devolve 403', async () => {
    const res = await adminPut(
      new Request(`https://loja.exemplo.com/api/admin/products?id=${productId}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ price: 1 }),
      }),
    )
    assert.equal(res.status, 403)
  })

  it('PUT com sessao de usuario comum devolve 403', async () => {
    const res = await adminPut(
      new Request(`https://loja.exemplo.com/api/admin/products?id=${productId}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', cookie: userCookie },
        body: JSON.stringify({ price: 1 }),
      }),
    )
    assert.equal(res.status, 403)
  })

  it('PUT de produto inexistente devolve 404 (era o "200 que nao gravava")', async () => {
    const res = await adminPut(
      adminRequest('/api/admin/products?id=nao-existe-xyz', {
        method: 'PUT',
        body: JSON.stringify({ price: 10 }),
      }),
    )
    assert.equal(res.status, 404)
    const body = (await res.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'product_not_found')
  })

  it('PUT com preco negativo devolve 400', async () => {
    const res = await adminPut(
      adminRequest(`/api/admin/products?id=${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ price: -5 }),
      }),
    )
    assert.equal(res.status, 400)
  })

  it('PUT com preco nao numerico devolve 400', async () => {
    const res = await adminPut(
      adminRequest(`/api/admin/products?id=${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ price: 'caro' }),
      }),
    )
    assert.equal(res.status, 400)
  })

  it('DELETE de produto inexistente devolve 404', async () => {
    const res = await adminDelete(
      adminRequest('/api/admin/products?id=nao-existe-xyz', { method: 'DELETE' }),
    )
    assert.equal(res.status, 404)
  })

  it('POST cria com conversao e devolve o produto persistido', async () => {
    const res = await adminPost(
      adminRequest('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          name: 'ZZZ Produto POST de Teste',
          slug: `zzz-teste-post-${runId}`,
          category: catId,
          price: 10.5,
          stock: 1,
          active: false,
          images: ['https://img/teste-1'],
        }),
      }),
    )
    assert.equal(res.status, 201)
    const body = (await res.json()) as { data: { id: string; price: number; thumbnail: string } }
    assert.equal(body.data.price, 10.5)
    assert.equal(body.data.thumbnail, 'https://img/teste-1')

    const rows = await db.select().from(products).where(eq(products.id, body.data.id))
    assert.equal(rows[0].price, 1050)

    // cleanup deste produto extra
    await db.delete(productImages).where(eq(productImages.productId, body.data.id))
    await db.delete(products).where(eq(products.id, body.data.id))
  })
})
