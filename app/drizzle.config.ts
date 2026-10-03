import { defineConfig } from 'drizzle-kit'

/**
 * Configuracao do drizzle-kit.
 *
 * Fica na raiz de `app/` porque o drizzle-kit resolve `schema`, `out` e as
 * credenciais em relacao ao cwd, e porque e carregado por um loader proprio
 * antes de qualquer outro modulo do projeto. Por isso a leitura do ambiente
 * aqui e intencionalmente autonoma, sem import de `server/env`.
 *
 * NAO use `VITE_` para DATABASE_URL: o Vite substitui `import.meta.env.VITE_*`
 * em tempo de build e a senha do banco terminaria em `dist/assets/*.js`.
 */

const url = process.env.DATABASE_URL

if (!url || !(url.startsWith('postgresql://') || url.startsWith('postgres://'))) {
  throw new Error(
    'DATABASE_URL ausente ou invalida. Defina postgresql://... em app/.env antes de rodar drizzle-kit.',
  )
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url },
  strict: true,
  verbose: true,
})
