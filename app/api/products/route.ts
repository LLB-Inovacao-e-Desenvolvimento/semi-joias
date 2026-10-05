import { eq } from 'drizzle-orm'
import { getDb } from '../../server/db/index.js'
import { products, productImages } from '../../src/db/schema.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  try {
    const db = getDb()
    const productRows = await db
      .select()
      .from(products)
      .where(eq(products.active, true))

    const imageRows = await db.select().from(productImages)
    const imageMap = new Map<string, string[]>()
    for (const img of imageRows) {
      if (!imageMap.has(img.productId)) imageMap.set(img.productId, [])
      imageMap.get(img.productId)!.push(img.url)
    }

    const productsData = productRows.map((p) => {
      const images = (imageMap.get(p.id) || []).sort()
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        category: p.categoryId,
        subcategory: p.subcategory,
        brand: '',
        description: p.shortDescription || '',
        shortDescription: p.shortDescription || '',
        richDescription: p.richDescription || '',
        benefits: p.benefits || [],
        price: p.price,
        compareAtPrice: p.compareAtPrice || undefined,
        discount: p.discount || undefined,
        images,
        thumbnail: images[0] || '',
        stock: p.stock,
        sku: p.sku || '',
        tags: p.tags || [],
        featured: p.featured || false,
        new: p.new || false,
        bestSeller: p.bestSeller || false,
        promotion: p.promotion || false,
        badge: p.badge as any,
        color: p.color || undefined,
        size: p.size || undefined,
        weight: p.weight || undefined,
        details: p.details ? JSON.parse(p.details) : undefined,
        kit: p.kit ? JSON.parse(p.kit) : undefined,
        active: p.active,
        isCustom: p.isCustom || false,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }
    })

    return Response.json({ data: productsData })
  } catch (err) {
    console.error('[api/products GET]', err)
    return Response.json({ error: 'Failed to load products' }, { status: 500 })
  }
}
