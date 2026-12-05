import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../../server/db/index.js'
import { users } from '../../src/db/schema.js'
import { randomBytes } from 'node:crypto'
import { sendEmail, buildResetPasswordEmail } from '../../server/lib/email.js'
import { readJson, parseBody, badRequest } from '../../server/auth/body.js'
import { jsonOk } from '../../server/auth/guard.js'
import { emailSchema } from '../../server/auth/body.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/auth/forgot-password
 *
 * Recebe um email, gera um token de reset de senha de uso unico, armazena no
 * banco com expiracao de 1 hora e envia o link por email.
 *
 * Resposta sempre 200 com a mesma mensagem, independentemente de o email
 * existir ou nao. Isso evita enumeracao de emails cadastrados na loja.
 */
export async function POST(request: Request): Promise<Response> {
  const body = await readJson(request)
  if (body === null) return badRequest('Corpo da requisicao invalido.')

  const parsed = parseBody(body, z.object({ email: emailSchema }))
  if (!parsed.ok) return parsed.response

  const { email } = parsed.data
  const db = getDb()

  // Verifica se o email existe (sem revelar ao cliente)
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1)
  const record = rows[0]

  // Se o email nao existe, ainda assim retornamos sucesso para nao vazar
  // informacao. So geramos o token se o usuario existir.
  if (record) {
    const token = randomBytes(32).toString('base64url')
    const now = new Date()
    const expiresAt = new Date(now.getTime() + 60 * 60 * 1000) // 1 hora

    await db
      .update(users)
      .set({
        passwordResetToken: token,
        passwordResetExpires: expiresAt.toISOString(),
        updatedAt: now.toISOString(),
      })
      .where(eq(users.id, record.id))

    // Envia o email com o link de reset
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:5173'
    const resetUrl = `${baseUrl}/reset-password?token=${token}`

    try {
      await sendEmail(buildResetPasswordEmail(email, resetUrl))
    } catch {
      // Falha ao enviar email nao deve bloquear o fluxo. O token ja esta no
      // banco e pode ser reenviado por outra tentativa.
    }
  }

  // Sempre retorna 200 com a mesma mensagem, independente de o email existir.
  return jsonOk({
    ok: true,
    message: 'Se esse email estiver cadastrado, voce recebera um link para redefinir sua senha.',
  })
}
