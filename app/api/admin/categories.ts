import { getDb } from '../../server/db/index.js'
import { categories } from '../../src/db/schema.js'
import { readSessionCookie } from '../../server/auth/cookie.js'
import { resolveSession } from '../../server/auth/session.js'
import { readJson, parseBody, badRequest } from '../../server/auth/body.js'
import { z } from 'zod'
import { broadcast } from '../../server/lib/sync-server.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  order: z.number().optional(),
  featured: z.boolean().optional(),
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

export async function POST(request: Request): Promise<Response> {
  const guard = await requireAdmin(request)()
  if (guard) return guard

  const body = await readJson(request)
  if (!body) return badRequest('Corpo invalido.')

  const parsed = parseBody(body, categorySchema)
  if (!parsed.ok) return parsed.response

  const data = parsed.data
  const db = getDb()

  try {
    await db.insert(categories).values({
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      image: data.image || null,
      order: data.order ?? 0,
      featured: data.featured || false,
      active: data.active !== false,
    })
    broadcast('categories:changed', { action: 'add', category: data })
    return Response.json({ data: { id: data.id } }, { status: 201 })
  } catch (err: any) {
    console.error('[POST /api/admin/categories]', err)
    return errorResponse(500, 'insert_failed', 'Falha ao criar categoria.')
  }
}