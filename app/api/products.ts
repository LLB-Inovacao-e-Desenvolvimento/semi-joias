import { getDb } from '../server/db/index.js'
import { listActiveProducts } from '../server/lib/products.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Catalogo publico (leitura da loja).
 *
 * Contrato: precos em REAIS (ex.: 149.9), mesmo formato que o formulario
 * admin edita e que os componentes exibem com `formatPrice`. A conversao de
 * centavos (banco) acontece em `toPublicProduct`, dentro de
 * `listActiveProducts` — nunca aqui no handler.
 *
 * `cache-control: no-store`: esta resposta e a fonte do preco exibido na
 * vitrine. Qualquer camada de cache (CDN, browser cache heuristics) que
 * guardasse uma resposta antiga reintroduziria o preco anterior apos uma
 * alteracao administrativa — exatamente o bug original.
 */
export async function GET(): Promise<Response> {
  try {
    const db = getDb()
    const productsData = await listActiveProducts(db)

    return Response.json(
      { data: productsData },
      { headers: { 'cache-control': 'no-store' } },
    )
  } catch (err) {
    console.error('[api/products GET]', err)
    return Response.json({ error: 'Failed to load products' }, { status: 500 })
  }
}
