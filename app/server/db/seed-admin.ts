/**
 * Seed do usuario administrador. Server-side, executed in Node.
 *
 * Substitui `setup-admin.mjs`, que gerava um hash PBKDF2 e mandava o
 * administrador cola-lo em `VITE_ADMIN_PASSWORD_HASH` -- que o Vite substituia
 * no bundle, publicando o hash para qualquer visitante (S-01, S-04).
 *
 * Regras:
 * - Nenhuma senha padrao no codigo. A senha vem de `ADMIN_SEED_PASSWORD` ou de
 *   `process.argv[3]`.
 * - `role: 'admin'` e explicito aqui, no servidor. O cliente nunca promove
 *   ninguem.
 * - Reexecutar com o mesmo email ATUALIZA o hash e nao duplica, para permitir
 *   troca de senhaadmin por linha de comando sem criar duplicata.
 *
 * Uso:
 *   ADMIN_SEED_EMAIL=admin@loja.com ADMIN_SEED_PASSWORD='...' npm run db:seed:admin
 *   node --experimental-strip-types server/db/seed-admin.ts admin@loja.com 'senha'
 */
import { eq } from 'drizzle-orm'
import { getDb } from '../db/index.js'
import { readDatabaseUrl } from '../env.js'
import { users } from '../../src/db/schema.js'
import { hashPassword, validatePasswordPolicy } from '../auth/password.js'
import { newId, revokeAllSessionsForUser } from '../auth/session.js'

function readArg(index: number): string | null {
  const value = process.argv[index]
  return value && value.length > 0 ? value : null
}

async function main(): Promise<void> {
  // Valida a configuracao antes de qualquer escrita.
  readDatabaseUrl()

  const email = (readArg(2) ?? process.env.ADMIN_SEED_EMAIL ?? '').trim().toLowerCase()
  const password = readArg(3) ?? process.env.ADMIN_SEED_PASSWORD ?? ''
  const name = (process.env.ADMIN_SEED_NAME ?? 'Administrador').trim()

  if (!email || !email.includes('@')) {
    throw new Error(
      'Informe o email do admin: npm run db:seed:admin -- admin@loja.com "senha" ou defina ADMIN_SEED_EMAIL',
    )
  }

  const policyError = validatePasswordPolicy(password)
  if (policyError) {
    throw new Error(`Senha recusada: ${policyError}. Defina ADMIN_SEED_PASSWORD ou passe como 3o argumento.`)
  }

  const db = getDb()
  const passwordHash = await hashPassword(password)
  const now = new Date().toISOString()

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
  const current = existing[0]

  if (current) {
    await db
      .update(users)
      .set({ passwordHash, role: 'admin', active: true, updatedAt: now })
      .where(eq(users.id, current.id))

    // Trocar a senha por fora da aplicacao invalida sessoes existentes: se o
    // hash mudou, quem tinha o cookie antigo nao deve continuar autenticado.
    await revokeAllSessionsForUser(current.id)

    process.stdout.write(
      `Admin atualizado: ${email}. Sessoes anteriores foram revogadas. Nao ha senha padrao no produto.\n`,
    )
    return
  }

  await db.insert(users).values({
    id: newId('usr'),
    email,
    name,
    passwordHash,
    role: 'admin',
    active: true,
    createdAt: now,
    updatedAt: now,
  })

  process.stdout.write(`Admin criado: ${email}. Agora faca login em /login.\n`)
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  process.stderr.write(`db:seed:admin falhou -> ${message}\n`)
  process.exitCode = 1
})
