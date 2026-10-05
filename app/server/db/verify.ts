/**
 * Verificacao de schema e dados, rodavel pelo CLI.
 *
 * `db:verify` responde a pergunta que `db:check` nao responde: o schema esta
 * aplicado no banco que o SERVIDOR usa, e nao apenas consistente no disco.
 *
 * Roda com `node --experimental-strip-types`, sem etapa de build. Nao usa
 * `tsx` nem `ts-node` para nao adicionar dependencia.
 */
import { eq, isNull, sql } from 'drizzle-orm'
import { getDb } from './index.js'
import { readDatabaseUrl } from '../env.js'
import { sessions, users } from '../../src/db/schema.js'

interface Check {
  name: string
  ok: boolean
  detail: string
}

async function main(): Promise<void> {
  readDatabaseUrl()
  const db = getDb()
  const checks: Check[] = []

  // `execute` devolve o envelope do driver HTTP, nao o array de linhas.
  const tableResult = await db.execute<{ table_name: string }>(sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `)

  const names = new Set(tableResult.rows.map((row) => row.table_name))
  const required = ['users', 'sessions', 'audit_log', 'categories', 'products', 'store_config', 'media']

  for (const table of required) {
    checks.push({
      name: `tabela ${table}`,
      ok: names.has(table),
      detail: names.has(table) ? 'presente' : 'AUSENTE',
    })
  }

  const totalUsers = await db.select({ id: users.id }).from(users)
  checks.push({
    name: 'contagem de usuarios',
    ok: true,
    detail: `${totalUsers.length}`,
  })

  const activeSessions = await db.select({ id: sessions.id }).from(sessions).where(isNull(sessions.revokedAt))
  checks.push({
    name: 'sessoes nao revogadas',
    ok: true,
    detail: `${activeSessions.length}`,
  })

  // `users_email_idx` e `sessions_token_hash_idx` tem que existir: sao o que
  // torna login e validacao de sessao O(log n) em vez de O(n).
  const indexResult = await db.execute<{ indexname: string }>(sql`
    SELECT indexname
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename IN ('users', 'sessions')
  `)
  const indexNames = new Set(indexResult.rows.map((row) => row.indexname))
  for (const index of ['users_email_idx', 'sessions_token_hash_idx', 'sessions_user_idx']) {
    checks.push({
      name: `indice ${index}`,
      ok: indexNames.has(index),
      detail: indexNames.has(index) ? 'presente' : 'AUSENTE',
    })
  }

  const adminCount = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.role, 'admin'))

  checks.push({
    name: 'administrador cadastrado',
    ok: adminCount.length > 0,
    detail:
      adminCount.length > 0
        ? `${adminCount.length} (${adminCount.map((a) => a.email).join(', ')})`
        : 'nenhum. Rode: npm run db:seed:admin -- admin@loja.com "senha"',
  })

  const failed = checks.filter((check) => !check.ok)

  for (const check of checks) {
    process.stdout.write(`${check.ok ? 'OK  ' : 'FALHA'} ${check.name}: ${check.detail}\n`)
  }

  process.stdout.write(`\n${checks.length - failed.length}/${checks.length} verificacoes passaram\n`)

  if (failed.length > 0) {
    process.exitCode = 1
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  process.stderr.write(`db:verify falhou -> ${message}\n`)
  process.exitCode = 1
})
