import { eq } from 'drizzle-orm'
import { getDb } from '../../server/db/index.js'
import { products, productImages } from '../../src/db/schema.js'
import { readSessionCookie } from '../../server/auth/cookie.js'
import { resolveSession } from '../../server/auth/session.js'
import { readJson, parseBody, badRequest, MAX_BODY_BYTES_MEDIA } from '../../server/auth/body.js'
import { z } from 'zod'
import { broadcast } from '../../server/lib/sync-server.js'
import { reaisToCents, MoneyError } from '../../server/lib/money.js'
import { toPublicProduct, listProductImages } from '../../server/lib/products.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Contrato deste endpoint (admin):
 *
 * - ENTRADA: precos em REAIS (`number` decimal), como o formulario envia.
 *   A conversao para centavos acontece aqui, na borda, via `reaisToCents`.
 * - SAIDA: o produto persistido, com precos ja reconvertidos para REAIS
 *   (mesmo contrato do GET publico). O cliente deve adotar o objeto
 *   retornado como fonte de verdade, e nao o que foi enviado.
 *
 * Antonia historica: o PUT anterior respondia 200 mesmo quando o `id` nao
 * existia (0 linhas afetadas) e devolvia o resultado crudo do driver. Era o
 * motivo de "salvar com sucesso" sem nada mudar na loja. Agora `returning()`
 * e obrigatorio e 0 linhas viram 404.
 */

// A conversao reais->centavos mora no `.transform` da borda: depois do parse,
// `price`/`compareAtPrice` ja estao no formato do banco.
const priceRequired = z
  .number()
  .finite()
  .min(0, 'Preco nao pode ser negativo.')
  .transform((v) => reaisToCents(v))

const priceOptional = priceRequired.optional()

const priceNullableOptional = z
  .number()
  .finite()
  .min(0, 'Preco nao pode ser negativo.')
  .nullable()
  .optional()
  .transform((v) => (v == null ? v : reaisToCents(v)))

const baseFields = {
  name: z.string().min(1),
  slug: z.string().min(1),
  categoryId: z.string().optional(),
  category: z.string().min(1),
  subcategory: z.string().optional().nullable(),
  shortDescription: z.string().optional().nullable(),
  richDescription: z.string().optional().nullable(),
  price: priceRequired,
  compareAtPrice: priceNullableOptional,
  discount: z.number().min(0).max(100).optional().nullable(),
  stock: z.number().int().min(0).default(0),
  sku: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  new: z.boolean().optional(),
  bestSeller: z.boolean().optional(),
  promotion: z.boolean().optional(),
  badge: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  size: z.string().optional().nullable(),
  weight: z.string().optional().nullable(),
  benefits: z.array(z.string()).optional(),
  details: z.any().optional().nullable(),
  kit: z.any().optional().nullable(),
  images: z.array(z.string()).optional(),
  active: z.boolean().optional(),
}

const productSchema = z.object(baseFields)

const updateSchema = z.object({
  ...baseFields,
  name: z.string().optional(),
  slug: z.string().optional(),
  category: z.string().optional(),
  price: priceOptional,
  stock: z.number().int().min(0).optional(),
})

function errorResponse(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

function requireAdmin(request: Request) {
  return async () => {
    const token = readSessionCookie(request)
    const session = await resolveSession(token)
    if (!session?.user || session.user.role !== 'admin') {
      return errorResponse(403, 'forbidden', 'Acesso restrito a administradores.')
    }
    return null
  }
}

function nowISO(): string {
  return new Date().toISOString()
}

/**
 * Substitui a galeria inteira do produto quando `images` foi enviada.
 *
 * `product_images` e a unica fonte de imagens do GET publico. Sem este bloco,
 * um produto criado/editado pelo admin ficava sem foto na loja mesmo com
 * imagens no formulario. Quando `images` nao vem no payload (PATCH parcial),
 * a galeria existente e preservada.
 */
async function replaceProductImages(
  db: ReturnType<typeof getDb>,
  productId: string,
  images: string[],
): Promise<void> {
  await db.delete(productImages).where(eq(productImages.productId, productId))
  if (images.length > 0) {
    await db.insert(productImages).values(
      images.map((url, position) => ({ productId, url, position })),
    )
  }
}

export async function POST(request: Request): Promise<Response> {
  const guard = await requireAdmin(request)()
  if (guard) return guard

  const body = await readJson(request, MAX_BODY_BYTES_MEDIA)
  if (!body) return badRequest('Corpo invalido.')

  const parsed = parseBody(body, productSchema)
  if (!parsed.ok) return parsed.response

  const data = parsed.data
  const db = getDb()

  const id = `p${Date.now()}`
  const now = nowISO()

  // Support both categoryId and category from form
  const categoryId = data.categoryId || data.category

  try {
    const inserted = await db
      .insert(products)
      .values({
        id,
        name: data.name,
        slug: data.slug,
        categoryId,
        subcategory: data.subcategory || null,
        shortDescription: data.shortDescription || null,
        richDescription: data.richDescription || null,
        price: data.price,
        compareAtPrice: data.compareAtPrice ?? null,
        discount: data.discount || null,
        stock: data.stock,
        sku: data.sku || null,
        tags: data.tags || [],
        featured: data.featured || false,
        new: data.new || false,
        bestSeller: data.bestSeller || false,
        promotion: data.promotion || false,
        badge: data.badge || null,
        color: data.color || null,
        size: data.size || null,
        weight: data.weight || null,
        benefits: data.benefits || [],
        details: data.details ? JSON.stringify(data.details) : null,
        kit: data.kit ? JSON.stringify(data.kit) : null,
        active: data.active ?? true,
        createdAt: now,
        updatedAt: now,
      })
      .returning()

    const row = inserted[0]
    if (!row) throw new Error('insert sem retorno')

    if (data.images?.length) {
      await replaceProductImages(db, id, data.images)
    }

    const images = await listProductImages(db, id)
    const created = toPublicProduct(row, images)
    broadcast('products:changed', { action: 'add', product: created })

    return Response.json({ data: created }, { status: 201, headers: { 'cache-control': 'no-store' } })
  } catch (err: any) {
    if (err instanceof MoneyError) {
      return errorResponse(400, 'invalid_price', err.message)
    }
    console.error('[POST /api/admin/products]', err)
    return errorResponse(500, 'insert_failed', 'Falha ao criar produto.')
  }
}

export async function PUT(request: Request): Promise<Response> {
  const guard = await requireAdmin(request)()
  if (guard) return guard

  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return badRequest('ID invalido.')

  const body = await readJson(request, MAX_BODY_BYTES_MEDIA)
  if (!body) return badRequest('Corpo invalido.')

  const parsed = parseBody(body, updateSchema)
  if (!parsed.ok) return parsed.response

  const data = parsed.data
  const updates: Record<string, unknown> = { updatedAt: nowISO() }
  if (data.name !== undefined) updates.name = data.name
  if (data.slug !== undefined) updates.slug = data.slug
  if (data.categoryId !== undefined) updates.categoryId = data.categoryId
  else if (data.category !== undefined) updates.categoryId = data.category
  if (data.subcategory !== undefined) updates.subcategory = data.subcategory
  if (data.shortDescription !== undefined) updates.shortDescription = data.shortDescription
  if (data.richDescription !== undefined) updates.richDescription = data.richDescription
  if (data.price !== undefined) updates.price = data.price
  if (data.compareAtPrice !== undefined) updates.compareAtPrice = data.compareAtPrice
  if (data.discount !== undefined) updates.discount = data.discount
  if (data.stock !== undefined) updates.stock = data.stock
  if (data.sku !== undefined) updates.sku = data.sku
  if (data.tags !== undefined) updates.tags = data.tags
  if (data.featured !== undefined) updates.featured = data.featured
  if (data.new !== undefined) updates.new = data.new
  if (data.bestSeller !== undefined) updates.bestSeller = data.bestSeller
  if (data.promotion !== undefined) updates.promotion = data.promotion
  if (data.badge !== undefined) updates.badge = data.badge
  if (data.color !== undefined) updates.color = data.color
  if (data.size !== undefined) updates.size = data.size
  if (data.weight !== undefined) updates.weight = data.weight
  if (data.benefits !== undefined) updates.benefits = data.benefits
  if (data.details !== undefined) updates.details = data.details ? JSON.stringify(data.details) : null
  if (data.kit !== undefined) updates.kit = data.kit ? JSON.stringify(data.kit) : null
  if (data.active !== undefined) updates.active = data.active

  const db = getDb()
  try {
    const rows = await db.update(products).set(updates).where(eq(products.id, id)).returning()
    const row = rows[0]
    if (!row) {
      // O id nao existe no banco: nada foi persistido. Responder 200 aqui
      // era o que fazia o painel "confirmar" uma alteracao que nunca aconteceu.
      return errorResponse(404, 'product_not_found', 'Produto nao encontrado.')
    }

    if (data.images !== undefined) {
      await replaceProductImages(db, id, data.images)
    }

    const images = await listProductImages(db, id)
    const updated = toPublicProduct(row, images)
    broadcast('products:changed', { action: 'update', product: updated })
    return Response.json({ data: updated }, { headers: { 'cache-control': 'no-store' } })
  } catch (err: any) {
    if (err instanceof MoneyError) {
      return errorResponse(400, 'invalid_price', err.message)
    }
    console.error('[PUT /api/admin/products]', err)
    return errorResponse(500, 'update_failed', 'Falha ao atualizar produto.')
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const guard = await requireAdmin(request)()
  if (guard) return guard

  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return badRequest('ID invalido.')

  const db = getDb()
  try {
    await db.delete(productImages).where(eq(productImages.productId, id))
    const rows = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id })
    if (rows.length === 0) {
      return errorResponse(404, 'product_not_found', 'Produto nao encontrado.')
    }
    broadcast('products:changed', { action: 'delete', productId: id })
    return Response.json({ data: { id } }, { headers: { 'cache-control': 'no-store' } })
  } catch (err: any) {
    console.error('[DELETE /api/admin/products]', err)
    return errorResponse(500, 'delete_failed', 'Falha ao deletar produto.')
  }
}
