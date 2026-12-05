import { asc, eq } from 'drizzle-orm'
import type { Database } from '../db/index.js'
import { products, productImages, type ProductRow, type ProductImageRow } from '../../src/db/schema.js'
import { centsToReais } from './money.js'

/**
 * Serializacao do produto para os consumidores da API (loja publica e painel
 * admin). E o UNICO lugar do servidor que converte o formato do banco
 * (centavos, colunas snake_case, details/kit como JSON texto) para o formato
 * do frontend (reais, camelCase, objetos parseados).
 *
 * Antes deste modulo, `api/products.ts` (publico) e `api/admin/products.ts`
 * serializavam cada um do seu jeito: o publico devolvia centavos brutos e o
 * admin devolvia o resultado crudo do driver. Fontes diferentes para o mesmo
 * conceito eram a receita do "preco diverge entre painel e loja".
 */
export function toPublicProduct(row: ProductRow, images: string[]) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.categoryId,
    subcategory: row.subcategory,
    brand: '',
    description: row.richDescription || row.shortDescription || '',
    shortDescription: row.shortDescription || '',
    richDescription: row.richDescription || '',
    benefits: row.benefits || [],
    price: centsToReais(row.price),
    compareAtPrice: row.compareAtPrice != null ? centsToReais(row.compareAtPrice) : undefined,
    discount: row.discount || undefined,
    images,
    thumbnail: images[0] || '',
    stock: row.stock ?? 0,
    sku: row.sku || '',
    tags: row.tags || [],
    featured: row.featured || false,
    new: row.new || false,
    bestSeller: row.bestSeller || false,
    promotion: row.promotion || false,
    badge: (row.badge as string | undefined) || undefined,
    color: row.color || undefined,
    size: row.size || undefined,
    weight: row.weight || undefined,
    details: parseJsonColumn(row.details),
    kit: parseJsonColumn(row.kit),
    active: row.active,
    isCustom: row.isCustom || false,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/**
 * `details`/`kit` sao colunas de texto JSON. Produtos antigos podem ter um
 * valor invalido (edicao manual, migracao interrompida). Um `JSON.parse` sem
 * guarda derrubaria a serializacao do catalogo INTEIRO por causa de uma linha.
 * Aqui o valor invalido vira `undefined` e o produto segue sem os detalhes.
 */
function parseJsonColumn(value: string | null | undefined): unknown | undefined {
  if (!value) return undefined
  try {
    return JSON.parse(value) as unknown
  } catch {
    return undefined
  }
}

/** Galeria de um produto, ordenada por `position`. */
export async function listProductImages(db: Database, productId: string): Promise<string[]> {
  const rows = await db
    .select()
    .from(productImages)
    .where(eq(productImages.productId, productId))
    .orderBy(asc(productImages.position))
  return rows.map((r: ProductImageRow) => r.url)
}

/**
 * Catalogo publico: apenas produtos ativos, com imagens ja agregadas.
 * Consultas separadas (em vez de JOIN) porque o driver neon-http nao suporta
 * transactions — duas leituras autonomas sao consistentes o suficiente para
 * exibicao de catalogo.
 */
export async function listActiveProducts(db: Database) {
  const productRows = await db
    .select()
    .from(products)
    .where(eq(products.active, true))

  const imageRows = await db
    .select()
    .from(productImages)
    .orderBy(asc(productImages.position))

  const imageMap = new Map<string, string[]>()
  for (const img of imageRows) {
    if (!imageMap.has(img.productId)) imageMap.set(img.productId, [])
    imageMap.get(img.productId)!.push(img.url)
  }

  return productRows.map((row) => toPublicProduct(row, imageMap.get(row.id) ?? []))
}
