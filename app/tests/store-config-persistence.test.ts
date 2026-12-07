/**
 * Integracao do fluxo "Editor da Homepage" -> API -> banco -> leitura publica.
 *
 * Este teste exercita o handler REAL (`server/api/store-config`) contra o
 * Neon real, com sessao de admin temporaria, e confere a PERSISTENCIA lendo a
 * tabela direto — nunca so pelo status HTTP.
 *
 * O que fica provado:
 * 1. PUT sem sessao -> 403 (anonimo nao altera configuracao).
 * 2. PUT com sessao de admin -> 200 E a tabela `store_config` confere.
 * 3. Payload com imagem data-URL acima de 4 KB e aceito (o teto padrao de
 *    `readJson` recusaria com 400 antes de chegar ao banco).
 * 4. GET publico devolve exatamente o que foi persistido.
 * 5. Editar e excluir banner tambem persistem (CRUD).
 *
 * SEGURANCA: `store_config` e um singleton. O teste:
 *  - le a linha original antes de qualquer escrita;
 *  - monta o payload a partir do ORIGINAL (so hero/banners mudam);
 *  - salva um backup em arquivo antes de escrever;
 *  - restaura a linha original no `after` (roda mesmo se o teste falhar).
 *
 * Execucao: npm run test:auth -- tests/store-config-persistence.test.ts
 */
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { eq } from 'drizzle-orm'
import { getDb } from '../server/db/index'
import { readDatabaseUrl } from '../server/env'
import { storeConfig, users } from '../src/db/schema'
import { hashPassword } from '../server/auth/password'
import { createSession, newId } from '../server/auth/session'
import { SESSION_COOKIE_NAME } from '../server/auth/cookie'
import { GET as storeConfigGet, PUT as storeConfigPut } from '../server/api/store-config'

readDatabaseUrl()
const db = getDb()

const SINGLETON_ID = 'singleton'
const runId = Date.now().toString(36)
const adminEmail = `tst-home-${runId}@exemplo.com`

let adminUserId = ''
let adminCookie = ''
let originalRow: { data: string; updatedAt: string } | null = null
let backupPath = ''

/** Payload de imagem grande o bastante para estourar o teto padrao de 4 KB. */
const BIG_IMAGE = `data:image/png;base64,${'A'.repeat(9000)}`

async function readRow() {
  const rows = await db
    .select()
    .from(storeConfig)
    .where(eq(storeConfig.id, SINGLETON_ID))
    .limit(1)
  return rows[0] ?? null
}

async function readConfigObject() {
  const row = await readRow()
  if (!row) return null
  return JSON.parse(row.data) as Record<string, any>
}

function adminRequest(body: unknown): Request {
  return new Request('https://loja.exemplo.com/api/store-config', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', cookie: adminCookie },
    body: JSON.stringify(body),
  })
}

function anonymousRequest(body: unknown): Request {
  return new Request('https://loja.exemplo.com/api/store-config', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** Aplica a homepage de teste sobre a configuracao ORIGINAL. */
function buildPayload(original: Record<string, any>, homepage: Record<string, any>) {
  return { data: { ...original, homepage } }
}

before(async () => {
  const row = await readRow()
  if (!row) throw new Error('store_config singleton nao encontrado; abortando para nao destruir configuracao')
  originalRow = { data: row.data, updatedAt: row.updatedAt }

  const backupDir = join(tmpdir(), 'semi-joias-backups')
  try {
    const { mkdirSync } = await import('node:fs')
    mkdirSync(backupDir, { recursive: true })
  } catch {
    // usa o tmpdir padrao
  }
  backupPath = join(backupDir, `store-config-${runId}.json`)
  writeFileSync(backupPath, JSON.stringify(originalRow, null, 2))

  const id = newId('tst')
  const now = new Date().toISOString()
  await db.insert(users).values({
    id,
    email: adminEmail,
    name: 'Teste Homepage Admin',
    passwordHash: await hashPassword('SenhaForte123'),
    role: 'admin',
    active: true,
    createdAt: now,
    updatedAt: now,
  })
  adminUserId = id
  const { token } = await createSession(id, { userAgent: 'store-config.test', ip: '127.0.0.1' })
  adminCookie = `${SESSION_COOKIE_NAME}=${token}`
})

after(async () => {
  // Restaura a linha original exatamente como estava (inclusive updatedAt).
  if (originalRow) {
    await db
      .insert(storeConfig)
      .values({ id: SINGLETON_ID, data: originalRow.data, updatedAt: originalRow.updatedAt })
      .onConflictDoUpdate({
        target: storeConfig.id,
        set: { data: originalRow.data, updatedAt: originalRow.updatedAt },
      })
  }
  if (adminUserId) {
    await db.delete(users).where(eq(users.id, adminUserId))
  }
})

describe('PUT /api/store-config — persistencia real da homepage', () => {
  it('recusa anonimos (403) e nao grava nada', async () => {
    const before_ = await readConfigObject()
    const response = await storeConfigPut(anonymousRequest({ data: { name: 'INVASION' } }))

    assert.equal(response.status, 403)
    const after_ = await readConfigObject()
    assert.deepEqual(after_, before_, 'configuracao nao pode mudar sem sessao de admin')
  })

  it('persiste hero + banner com imagem grande no banco (nao so 200)', async () => {
    const original = (await readConfigObject())!
    const homepage = {
      ...(original.homepage ?? {}),
      hero: {
        title: 'Titulo Persistido E2E',
        subtitle: 'Subtitulo Persistido E2E',
        ctaPrimary: { text: 'Comprar Agora', link: '/catalogo' },
        ctaSecondary: { text: 'Ver Novidades', link: '/novidades' },
        image: BIG_IMAGE,
      },
      banners: [
        {
          id: 'b-e2e-1',
          image: BIG_IMAGE,
          link: '/catalogo',
          alt: 'Banner E2E',
          enabled: true,
          order: 0,
        },
      ],
    }

    const body = buildPayload(original, homepage)
    const bodyBytes = JSON.stringify(body).length
    assert.ok(bodyBytes > 4096, `payload precisa estourar o teto padrao de 4 KB (hoje: ${bodyBytes})`)

    const response = await storeConfigPut(adminRequest(body))
    assert.equal(response.status, 200, `PUT falhou: ${await response.clone().text()}`)

    // Prova de persistencia: leitura DIRETA na tabela.
    const persisted = await readConfigObject()
    assert.equal(persisted!.homepage.hero.title, 'Titulo Persistido E2E')
    assert.equal(persisted!.homepage.hero.subtitle, 'Subtitulo Persistido E2E')
    assert.equal(persisted!.homepage.hero.ctaPrimary.text, 'Comprar Agora')
    assert.equal(persisted!.homepage.hero.ctaSecondary.link, '/novidades')
    assert.equal(persisted!.homepage.hero.image, BIG_IMAGE)
    assert.equal(persisted!.homepage.banners.length, 1)
    assert.equal(persisted!.homepage.banners[0].alt, 'Banner E2E')

    // Leitura publica entrega o mesmo conteudo.
    const publicResponse = await storeConfigGet()
    assert.equal(publicResponse.status, 200)
    const publicPayload = (await publicResponse.json()) as { config: Record<string, any> }
    assert.equal(publicPayload.config.homepage.hero.title, 'Titulo Persistido E2E')
    assert.equal(publicPayload.config.homepage.banners.length, 1)
  })

  it('edita e exclui banner com persistencia confirmada', async () => {
    const original = (await readConfigObject())!

    // Edicao
    const edited = {
      ...(original.homepage ?? {}),
      banners: original.homepage.banners.map((b: any) => ({ ...b, alt: 'Banner Editado E2E' })),
    }
    const editResponse = await storeConfigPut(adminRequest(buildPayload(original, edited)))
    assert.equal(editResponse.status, 200)

    let persisted = await readConfigObject()
    assert.equal(persisted!.homepage.banners[0].alt, 'Banner Editado E2E')

    // Exclusao
    const removed = {
      ...(original.homepage ?? {}),
      banners: [],
    }
    const removeResponse = await storeConfigPut(adminRequest(buildPayload(persisted!, removed)))
    assert.equal(removeResponse.status, 200)

    persisted = await readConfigObject()
    assert.equal(persisted!.homepage.banners.length, 0)
    // O resto da configuracao (titulos, seo, contato) continua intacto.
    assert.equal(persisted!.name, original.name)
  })

  it('persiste a composicao das secoes (enabled, order, title, config)', async () => {
    // E o dado que decide o que a home publica renderiza. Se ele nao
    // sobreviver ao PUT, a configuracao salva no admin volta ao normal no
    // proximo load — que era exatamente o sintoma do bug.
    const original = (await readConfigObject())!
    const originalSections = original.homepage?.sections ?? []

    const sections = [
      { ...originalSections[0], id: 'benefits', type: 'benefits', title: 'Titulo Editado', enabled: false, order: 9, config: {} },
      { id: 'featured', type: 'products', title: 'Em Destaque', enabled: true, order: 1, config: { source: 'featured', limit: 3 } },
      { id: 'news', type: 'products', title: 'Novidades', enabled: true, order: 2, config: { source: 'new', limit: 6 } },
    ]

    const homepage = { ...(original.homepage ?? {}), sections }
    const response = await storeConfigPut(adminRequest(buildPayload(original, homepage)))
    assert.equal(response.status, 200, `PUT falhou: ${await response.clone().text()}`)

    // Prova de persistencia: leitura DIRETA na tabela.
    const persisted = await readConfigObject()
    const persistedSections = persisted!.homepage.sections
    assert.equal(persistedSections.length, 3)
    assert.equal(persistedSections[0]!.id, 'benefits')
    assert.equal(persistedSections[0]!.enabled, false)
    assert.equal(persistedSections[0]!.title, 'Titulo Editado')
    assert.equal(persistedSections[0]!.order, 9)
    assert.equal(persistedSections[1]!.config.source, 'featured')
    assert.equal(persistedSections[1]!.config.limit, 3)
    assert.equal(persistedSections[2]!.config.source, 'new')
    assert.equal(persistedSections[2]!.config.limit, 6)

    // A leitura publica entrega a mesma composicao.
    const publicResponse = await storeConfigGet()
    const publicPayload = (await publicResponse.json()) as { config: Record<string, any> }
    assert.deepEqual(
      publicPayload.config.homepage.sections.map((s: any) => ({ id: s.id, enabled: s.enabled, order: s.order })),
      sections.map(s => ({ id: s.id, enabled: s.enabled, order: s.order })),
    )
  })

  it('nao apaga a homepage quando o payload nao a traz (save de outra tela)', async () => {
    const original = (await readConfigObject())!
    const homepage = {
      ...(original.homepage ?? {}),
      hero: { ...(original.homepage?.hero ?? {}), title: 'Titulo Que Precisa Sobreviver' },
    }
    const saved = await storeConfigPut(adminRequest(buildPayload(original, homepage)))
    assert.equal(saved.status, 200)

    // Payload SEM a chave homepage (ex.: tela de Configuracoes da loja).
    const withoutHomepage: Record<string, any> = { ...original }
    delete withoutHomepage.homepage
    const response = await storeConfigPut(adminRequest({ data: withoutHomepage }))
    assert.equal(response.status, 200)

    const persisted = await readConfigObject()
    assert.equal(
      persisted!.homepage.hero.title,
      'Titulo Que Precisa Sobreviver',
      'homepage nao pode ser apagada por um save que nao a envia',
    )
  })
})
