/**
 * Runner dos testes de autenticacao.
 *
 * Por que nao `node --test tests/*.ts` direto: os arquivos importam
 * `../../src/db/schema` e os handlers de `server/api/**`, e o type stripping nativo do
 * Node nao resolve os aliases e o caso de extensao que o Vite usa. Em vez de
 * adicionar `tsx` como dependencia, empacotamos com o `esbuild` que ja vem com
 * o Vite e rodamos o bundle com o runner nativo do Node.
 *
 * Os testes de sessao rodam contra o banco real de `DATABASE_URL`, em rede. Nao
 * ha mock: um mock de sessao nao provaria que `revoked_at` bloqueia nem que o
 * SHA-256 do token casa com a linha persistida.
 *
 * Uso: node scripts/run-auth-tests.mjs [tests/*.test.ts ...]
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const TEST_DIR = 'tests'

const entryPoints =
  process.argv.length > 2
    ? process.argv.slice(2)
    : readdirSync(TEST_DIR)
        .filter((file) => file.endsWith('.test.ts'))
        .sort()
        .map((file) => join(TEST_DIR, file))

if (entryPoints.length === 0) {
  console.error(`nenhum teste encontrado em ${TEST_DIR}/`)
  process.exit(1)
}

const outDir = mkdtempSync(join(tmpdir(), 'semijoias-auth-'))

try {
  for (const [index, entryPoint] of entryPoints.entries()) {
    const outfile = join(outDir, `test-${index}.mjs`)

    await build({
      entryPoints: [entryPoint],
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node22',
      sourcemap: 'inline',
      // Modulos do cliente importam com o alias `@/`do Vite; sem isto o bundle
      // de testes de store (ex.: tests/store-prices.test.ts) nao resolve.
      alias: { '@': resolve(process.cwd(), 'src') },
      // O driver do Neon fala HTTP e o `node:test` precisa de metodos nativos.
      external: ['node:test', 'node:assert/strict', 'node:crypto'],
      logLevel: 'warning',
      define: { 'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'test') },
    })

    await import(pathToFileURL(outfile).href)
  }
} finally {
  rmSync(outDir, { recursive: true, force: true })
}
