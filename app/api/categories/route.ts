import { eq } from 'drizzle-orm'
import { getDb } from '../../server/db/index.js'
import { categories } from '../../src/db/schema.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  try {
    const db = getDb()
    const rows = await db
      .select()
      .from(categories)
      .where(eq(categories.active, true))
      .orderBy(categories.order, categories.name)

    return Response.json({ data: rows })
  } catch (err) {
    console.error('[api/categories GET]', err)
    return Response.json({ error: 'Failed to load categories' }, { status: 500 })
  }
}
