import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { getServerEnv } from '../env.js'
// Import relativo, e nao o alias `@/`: o alias aponta para `src/*` e e
// resolvido pelo Vite/tsconfig do cliente. O runtime de Vercel Functions e o
// loader do drizzle-kit nao compartilham essa resolucao, e um import por
// alias aqui quebraria em producao sem quebrar no typecheck.
import * as schema from '../../src/db/schema.js'

/**
 * Cliente Drizzle para Neon, lado servidor.
 *
 * `neon-http` fala com o Postgres pelo endpoint HTTP do Neon. Isso e o que
 * torna o modulo compativel com Vercel Functions (Edge/Serverless), onde
 * nao existe socket TCP para o driver `postgres` classico.
 *
 * Limitacao conhecida e relevante para as fases seguintes: o HTTP driver
 * NAO suporta transactions interativas (BEGIN/COMMIT) nem `neon()` dentro de
 * callback. Operacoes que precisam de atomicidade -- ajuste de estoque com
 * movimentacao, criacao de pedido com baixa de estoque -- exigem a troca
 * para `drizzle-orm/neon-serverless` (WebSocket, requer `ws`) ou o uso de
 * `sql`/CTE em uma unica sentenca. Esta e uma decisao de Fase A/C e nao foi
 * implementada aqui.
 */

export type Database = ReturnType<typeof createDatabase>

export function createDatabase(connectionString: string) {
  return drizzle(neon(connectionString), { schema })
}

let instance: Database | null = null

/**
 * Retorna o cliente singleton do processo.
 *
 * Em Serverless cada invocacao pode criar um cliente novo; o cache no modulo
 * evita recriar o driver dentro da mesma instancia quente.
 */
export function getDb(): Database {
  if (!instance) {
    instance = createDatabase(getServerEnv().DATABASE_URL)
  }
  return instance
}

/** `true` quando o processo tem configuracao valida de banco. */
export function isDbConfigured(): boolean {
  try {
    getServerEnv()
    return true
  } catch {
    return false
  }
}
