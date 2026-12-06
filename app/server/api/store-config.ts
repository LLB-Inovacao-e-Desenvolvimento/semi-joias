import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../db/index.js'
import { storeConfig } from '../../src/db/schema.js'
import { readSessionCookie } from '../auth/cookie.js'
import { resolveSession } from '../auth/session.js'
import { readJson, parseBody, badRequest, MAX_BODY_BYTES_MEDIA } from '../auth/body.js'
import { broadcast } from '../lib/sync-server.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const STORE_CONFIG_SINGLETON_ID = 'singleton'

const storeConfigSchema = z.object({
  data: z.record(z.string(), z.unknown()),
})

function errorResponse(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function withDefaults(payload: Record<string, unknown>): Record<string, unknown> {
  const defaults = {
    qrCodeUrl: '/pix-qr.jpg',
  }
  return { ...defaults, ...payload }
}

async function getConfigFromDb(): Promise<Record<string, unknown> | null> {
  const db = getDb()
  const rows = await db
    .select()
    .from(storeConfig)
    .where(eq(storeConfig.id, STORE_CONFIG_SINGLETON_ID))
    .limit(1)
  const record = rows[0]
  if (!record) return null
  try {
    return JSON.parse(record.data) as Record<string, unknown>
  } catch {
    return null
  }
}

export async function GET(): Promise<Response> {
  const config = await getConfigFromDb()
  if (config === null) {
    return new Response(JSON.stringify({ config: withDefaults({}) }), {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    })
  }

  return new Response(JSON.stringify({ config: withDefaults(config) }), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

export async function PUT(request: Request): Promise<Response> {
  const token = readSessionCookie(request)
  const resolved = await resolveSession(token)
  const isAdmin = resolved?.user?.role === 'admin'

  if (!isAdmin) {
    return errorResponse(403, 'forbidden', 'Acesso restrito a administradores.')
  }

  // A homepage guarda imagens como data-URL (hero/banners), exatamente como os
  // produtos. Com o teto padrao de 4 KB qualquer upload faria o save inteiro
  // falhar com 400 antes de chegar ao banco.
  const body = await readJson(request, MAX_BODY_BYTES_MEDIA)
  if (body === null) {
    return badRequest('Corpo da requisição inválido.')
  }

  const parsed = parseBody(body, storeConfigSchema)
  if (!parsed.ok) return parsed.response

  const { data } = parsed.data

  // A homepage e a unica parte da configuracao que vive num sub-objeto do
  // registro. Se um cliente salvar OUTRA tela (ex.: Configuracoes da loja)
  // sem ter hidratado a homepage, o `data` chega sem essa chave e a gravacao
  // apagaria o trabalho do Editor da Homepage. Aqui a homepage ja persistida
  // e preservada quando o cliente nao a envia; quando envia, ela e gravada
  // como veio (substituicao integral, como o resto da configuracao).
  const existing = await getConfigFromDb()
  const merged =
    existing && existing.homepage !== undefined && data.homepage === undefined
      ? { ...data, homepage: existing.homepage }
      : data

  const now = new Date().toISOString()
  const db = getDb()
  const dataJson = JSON.stringify(withDefaults(merged))

  try {
    await db
      .insert(storeConfig)
      .values({
        id: STORE_CONFIG_SINGLETON_ID,
        data: dataJson,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: storeConfig.id,
        set: {
          data: dataJson,
          updatedAt: now,
        },
      })
    broadcast('settings:changed', { action: 'update', config: withDefaults(merged) })
  } catch (err) {
    console.error('Erro ao salvar store_config:', err)
    return errorResponse(500, 'internal_server_error', 'Erro ao salvar configuração.')
  }

  const saved = await getConfigFromDb()
  return new Response(JSON.stringify({ config: withDefaults(saved ?? merged) }), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}