import { eq } from 'drizzle-orm'
import { getDb } from '../../server/db/index.js'
import { products, productImages } from '../../src/db/schema.js'
import { readSessionCookie } from '../../server/auth/cookie.js'
import { resolveSession } from '../../server/auth/session.js'
import { readJson, parseBody, badRequest } from '../../server/auth/body.js'
import { z } from 'zod'
import { broadcast } from '../../server/lib/sync-server.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const productSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  categoryId: z.string().min(1),
  subcategory: z.string().optional().nullable(),
  shortDescription: z.string().optional().nullable(),
  richDescription: z.string().optional().nullable(),
  price: z.number().min(0),
  compareAtPrice: z.number().optional().nullable(),
  discount: z.number().min(0).max(100).optional().nullable(),
  stock: z.number().min(0).default(0),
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
  active: z.boolean().optional(),
})

const updateSchema = z.object({
  name: z.string().optional(),
  slug: z.string().optional(),
  categoryId: z.string().optional(),
  subcategory: z.string().optional().nullable(),
  shortDescription: z.string().optional().nullable(),
  richDescription: z.string().optional().nullable(),
  price: z.number().optional(),
  compareAtPrice: z.number().optional().nullable(),
  discount: z.number().optional().nullable(),
  stock: z.number().optional(),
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
  active: z.boolean().optional(),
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

export async function POST(request: Request): Promise<Response> {
  const guard = await requireAdmin(request)()
  if (guard) return guard

  const body = await readJson(request)
  if (!body) return badRequest('Corpo invalido.')

  const parsed = parseBody(body, productSchema)
  if (!parsed.ok) return parsed.response

  const data = parsed.data
  const db = getDb()

  const id = `p${Date.now()}`
  const now = nowISO()

  try {
    await db.insert(products).values({
      id,
      name: data.name,
      slug: data.slug,
      categoryId: data.categoryId,
      subcategory: data.subcategory || null,
      shortDescription: data.shortDescription || null,
      richDescription: data.richDescription || null,
      price: data.price,
      compareAtPrice: data.compareAtPrice || null,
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
      active: true,
      createdAt: now,
      updatedAt: now,
    })

    broadcast('products:changed', { action: 'add', product: { id, ...data, createdAt: now, updatedAt: now } })

    return Response.json({ data: { id } }, { status: 201 })
  } catch (err: any) {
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

  const body = await readJson(request)
  if (!body) return badRequest('Corpo invalido.')

  const parsed = parseBody(body, updateSchema)
  if (!parsed.ok) return parsed.response

  const data = parsed.data
  const updates: Record<string, unknown> = { updatedAt: nowISO() }
  if (data.name !== undefined) updates.name = data.name
  if (data.slug !== undefined) updates.slug = data.slug
  if (data.categoryId !== undefined) updates.categoryId = data.categoryId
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
    const result = await db.update(products).set(updates).where(eq(products.id, id))
    broadcast('products:changed', { action: 'update', product: { id, ...updates } })
    return Response.json({ data: result })
  } catch (err: any) {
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
    await db.delete(products).where(eq(products.id, id))
    broadcast('products:changed', { action: 'delete', productId: id })
    return Response.json({ data: { id } })
  } catch (err: any) {
    console.error('[DELETE /api/admin/products]', err)
    return errorResponse(500, 'delete_failed', 'Falha ao deletar produto.')
  }
}