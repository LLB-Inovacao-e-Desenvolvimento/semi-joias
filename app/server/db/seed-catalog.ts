/**
 * Seed do catalogo: popula `categories`, `products` e `product_images` a
 * partir do catalogo estatico de `src/data/products.ts`.
 *
 * POR QUE ESTE SCRIPT EXISTE
 * --------------------------
 * O painel admin edita o banco (`api/admin/products.ts`), mas as tabelas de
 * catalogo nasceram vazias: o site inteiro rodava em cima do mock do bundle
 * e qualquer PUT respondia 200 sem alterar linha nenhuma. Este script e o
 * "go-live" do catalogo real.
 *
 * CONVICOES
 * ---------
 * - Precos do mock estao em REAIS; o banco guarda CENTAVOS (ver
 *   `server/lib/money.ts`). A conversao e `reaisToCents` — nao faca
 *   `* 100` na mao aqui.
 * - IDEMPOTENTE: `onConflictDoNothing` em todas as tabelas. Rodar de novo
 *   NAO sobrescreve precos nem campos ja editados pelo admin. Para re-seed
 *   destrutivo, apague as linhas antes (acao manual, jamais automatizada).
 * - Nunca toca em `users`/`sessions`/pedidos.
 *
 * Uso: npm run db:seed:catalog
 */
import { sql } from 'drizzle-orm'
import { getDb } from '../db/index.js'
import { readDatabaseUrl } from '../env.js'
import { categories, products, productImages } from '../../src/db/schema.js'
import { PRODUCTS } from '../../src/data/products.js'
import { CATEGORY_IMAGES, unsplash } from '../../src/data/images.js'
import { reaisToCents } from '../lib/money.js'

/**
 * Espelho de `src/config/navigation.ts` -> `CATEGORIES`.
 *
 * Duplicado de proposito, em vez de importar `navigation.ts`: esse modulo do
 * cliente usa o alias `@/`, que o bundler do cliente (Vite) resolve mas o
 * `esbuild` de `scripts/run-server-script.mjs` nao. Sao 3 linhas constantes;
 * o custo do espelho e menor que o de um resolvedor de alias no runner.
 */
const categoryImage = (key: string): string => {
  const photoId = CATEGORY_IMAGES[key]
  return photoId ? unsplash(photoId, 800, 65) : ''
}

const SEED_CATEGORIES = [
  {
    id: 'joias',
    name: 'Joias',
    description: 'Ouro, prata e pedras preciosas com certificação de qualidade.',
    image: categoryImage('joias'),
  },
  {
    id: 'semi-joias',
    name: 'Semi Joias',
    description: 'Peças banhadas com acabamento impecável para o dia a dia.',
    image: categoryImage('semi-joias'),
  },
  {
    id: 'perfumes',
    name: 'Perfumes',
    description: 'Fragrâncias nacionais e importadas para todas as ocasiões.',
    image: categoryImage('perfumes'),
  },
]

async function main() {
  readDatabaseUrl() // falha cedo e com mensagem clara se DATABASE_URL faltar
  const db = getDb()

  // 1. Categorias (FK de products). Ids fixos: sao a mesma chave usada pelo
  //    frontend inteiro ('joias' | 'semi-joias' | 'perfumes').
  const catRows = await db
    .insert(categories)
    .values(
      SEED_CATEGORIES.map((c, i) => ({
        id: c.id,
        name: c.name,
        slug: c.id,
        description: c.description,
        image: c.image,
        order: i,
        featured: true,
        active: true,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: categories.id })

  console.log(`categories: ${catRows.length} inseridas (${SEED_CATEGORIES.length} no seed)`)

  // 2. Produtos. Preco convertido para centavos AQUI; details/kit viram JSON.
  const now = new Date().toISOString()
  const productValues = PRODUCTS.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    categoryId: p.category,
    subcategory: p.subcategory,
    shortDescription: p.shortDescription || null,
    richDescription: p.richDescription || null,
    price: reaisToCents(p.price),
    compareAtPrice: p.compareAtPrice != null ? reaisToCents(p.compareAtPrice) : null,
    discount: p.discount ?? null,
    stock: p.stock,
    sku: p.sku || null,
    tags: p.tags || [],
    featured: p.featured || false,
    new: p.new || false,
    bestSeller: p.bestSeller || false,
    promotion: p.promotion || false,
    badge: p.badge || null,
    color: p.color || null,
    size: p.size || null,
    weight: p.weight || null,
    benefits: p.benefits || [],
    details: p.details ? JSON.stringify(p.details) : null,
    kit: p.kit ? JSON.stringify(p.kit) : null,
    isCustom: false,
    active: true,
    createdAt: p.createdAt || now,
    updatedAt: p.updatedAt || now,
  }))

  const insertedProducts = await db
    .insert(products)
    .values(productValues)
    .onConflictDoNothing()
    .returning({ id: products.id })

  const insertedIds = new Set(insertedProducts.map((r) => r.id))
  console.log(`products: ${insertedIds.size} inseridos (${productValues.length} no seed)`)

  // 3. Imagens — somente para produtos inseridos nesta execucao, para nao
  //    apagar galerias que o admin possa ter editado depois do primeiro seed.
  const imageValues = PRODUCTS.filter((p) => insertedIds.has(p.id)).flatMap((p) =>
    (p.images || []).filter(Boolean).map((url, position) => ({
      productId: p.id,
      url,
      position,
    })),
  )

  if (imageValues.length > 0) {
    await db.insert(productImages).values(imageValues)
  }
  console.log(`product_images: ${imageValues.length} inseridas`)

  // 4. Verificacao amigavel: o que o GET publico vai enxergar.
  const visible = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
  console.log(`products totais no banco: ${visible[0]?.n}`)
}

main().catch((err) => {
  console.error('[db:seed:catalog] falhou:', err)
  process.exit(1)
})
