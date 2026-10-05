import { sql } from 'drizzle-orm'
import { getDb } from './index.js'

/**
 * Verificacao de conectividade e estado do schema.
 *
 * Usado por `GET /api/health`. Distingue tres situacoes que nao devem ser
 * reportadas com o mesmo codigo:
 *
 * - `ok`            banco responde e as tabelas da FASE A existem.
 * - `schema_stale`  banco responde, mas falta tabela da FASE A. O deploy
 *                   chegou antes da migration. Requer `db:migrate`.
 * - `unreachable`   sem credencial valida ou banco nao responde.
 *
 * Uma resposta `503` em `schema_stale` e deliberada: e melhor que o health
 * check falhar alto do que a API aceitar escritas em tabelas inexistentes.
 */

export type HealthStatus = 'ok' | 'schema_stale' | 'unreachable'

export interface HealthReport {
  status: HealthStatus
  checkedAt: string
  database: {
    reachable: boolean
    latencyMs: number | null
    missingTables: string[]
  }
  version: string
}

const REQUIRED_TABLES = [
  'users',
  'sessions',
  'audit_log',
  'categories',
  'products',
  'product_images',
  'store_config',
  'media',
  'orders',
  'order_items',
  'stock_movements',
  'finance_records',
  'promotions',
] as const

export async function checkHealth(): Promise<HealthReport> {
  const checkedAt = new Date().toISOString()

  if (!process.env.DATABASE_URL) {
    return {
      status: 'unreachable',
      checkedAt,
      database: { reachable: false, latencyMs: null, missingTables: [] },
      version: getServerEnvSafeVersion(),
    }
  }

  const db = getDb()
  const startedAt = Date.now()

  try {
    await db.execute(sql`select 1`)
  } catch {
    return {
      status: 'unreachable',
      checkedAt,
      database: { reachable: false, latencyMs: null, missingTables: [] },
      version: getServerEnvSafeVersion(),
    }
  }

  const latencyMs = Date.now() - startedAt

  let missingTables: string[] = []
  try {
    // `execute` devolve o envelope do driver, nao o array de linhas: o campo
    // `rows` e onde os registros ficam (NeonHttpQueryResult<T> = { rows: T[] }).
    const result = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public'`,
    )
    const present = new Set(result.rows.map((r) => r.table_name))
    missingTables = REQUIRED_TABLES.filter((t) => !present.has(t))
  } catch {
    // Sem permissao para information_schema. Nao e motivo para declarar o
    // banco insalubre: o `select 1` acima ja provou conectividade.
    missingTables = []
  }

  return {
    status: missingTables.length === 0 ? 'ok' : 'schema_stale',
    checkedAt,
    database: { reachable: true, latencyMs, missingTables },
    version: getServerEnvSafeVersion(),
  }
}

/** `NODE_ENV` com fallback, para nunca lancar em um health check. */
function getServerEnvSafeVersion(): string {
  return process.env.APP_VERSION ?? process.env.NODE_ENV ?? 'development'
}
