/**
 * Executa um script TypeScript do servidor (`server/**`) com Node puro.
 *
 * Por que nao `node --experimental-strip-types server/db/verify.ts`: o type
 * stripping nativo remove os tipos, mas nao faz resolucao de specifiers. Os
 * arquivos em `server/` importam sem extensao (`./index`), que e o que o bundler
 * da Vercel resolve e o que o type stripping nao sabe fazer. Adicionar `tsx`
 * resolveria, mas acrescenta uma dependencia so para dois scripts de manutencao
 * quando o `esbuild` do proprio Vite ja esta instalado.
 *
 * Uso: node scripts/run-server-script.mjs server/db/verify.ts
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const entry = process.argv[2]

if (!entry) {
  console.error('uso: node scripts/run-server-script.mjs <entrada.ts>')
  process.exit(1)
}

const outDir = mkdtempSync(join(tmpdir(), 'semijoias-script-'))
const outfile = join(outDir, 'entry.mjs')

try {
  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    sourcemap: 'inline',
    external: ['node:*'],
    logLevel: 'warning',
  })

  await import(pathToFileURL(outfile).href)
} finally {
  rmSync(outDir, { recursive: true, force: true })
}
