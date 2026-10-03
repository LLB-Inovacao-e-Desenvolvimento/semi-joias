import { z } from 'zod'

/**
 * Validacao das variaveis de ambiente do lado servidor.
 *
 * Regras inviolaveis:
 * - Nenhum valor lido aqui pode ser exposto ao bundle do cliente.
 * - Nenhuma variavel deste arquivo pode usar o prefixo `VITE_`. O Vite
 *   substitui literalmente `import.meta.env.VITE_*` em tempo de build, o que
 *   tornaria o valor publico. Se `DATABASE_URL` usasse `VITE_`, a string de
 *   conexao (com a senha) terminaria em `dist/assets/*.js`.
 */

const ServerEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL ausente')
    .refine((v) => v.startsWith('postgresql://') || v.startsWith('postgres://'), {
      message: 'DATABASE_URL deve ser uma connection string postgresql://',
    }),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().max(24 * 30).default(72),
})

export type ServerEnv = z.infer<typeof ServerEnvSchema>

let cached: ServerEnv | null = null

export function getServerEnv(): ServerEnv {
  if (cached) return cached

  const parsed = ServerEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
    SESSION_TTL_HOURS: process.env.SESSION_TTL_HOURS,
  })

  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ')
    throw new Error(`Configuracao de servidor invalida -> ${detail}`)
  }

  cached = parsed.data
  return cached
}

/**
 * Usado por `drizzle.config.ts`, que roda em Node puro fora do runtime de
 * Vercel e nao pode dependender do cache do modulo.
 */
export function readDatabaseUrl(): string {
  const url = process.env.DATABASE_URL
  const result = z
    .string()
    .min(1)
    .refine((v) => v.startsWith('postgresql://') || v.startsWith('postgres://'))
    .safeParse(url)
  if (!result.success) {
    throw new Error('DATABASE_URL ausente ou invalida. Defina em app/.env')
  }
  return result.data
}
