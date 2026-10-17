import { z } from 'zod'
import { jsonError } from './guard.js'

/**
 * Leitura e validacao do corpo de requests.
 *
 * Centralizado para que todos os endpoints mutaveis compartilhem o mesmo
 * comportamento em relacao a JSON malformado, tamanho exagerado e mensagens de
 * erro.
 */

const MAX_BODY_BYTES = 4096

/**
 * Teto para rotas que recebem imagens data-URL do painel (produtos).
 *
 * Enquanto o upload for base64 (decisao de storage ainda pendente), o corpo
 * de um produto com 3-4 fotos comprimidas passa facilmente de 4 KB e o
 * cadastro inteiro falharia com `Corpo invalido`. 4 MB fica abaixo do limite
 * de ~4,5 MB das Vercel Functions, entao a plataforma nao corta antes da
 * validacao. As rotas de auth etc. seguem com o teto apertado padrao.
 */
export const MAX_BODY_BYTES_MEDIA = 4 * 1024 * 1024

/** Le o corpo como JSON, ou `null` se for malformado ou grande demais. */
export async function readJson(request: Request, maxBytes = MAX_BODY_BYTES): Promise<unknown | null> {
  const declaredLength = request.headers.get('content-length')
  if (declaredLength) {
    const length = Number(declaredLength)
    if (Number.isFinite(length) && length > maxBytes) return null
  }

  try {
    const text = await request.text()
    if (text.length > maxBytes) return null
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

/** Corpo invalido: 400 com a lista de campos, sem revelar estado interno. */
export function badRequest(message: string, issues?: Array<{ path: string; message: string }>): Response {
  return jsonError(400, 'invalid_body', message, issues)
}

/**
 * Valida o corpo contra o schema. Retorna `Response` 400 em caso de falha, ou
 * o dado tipado para seguir.
 */
export function parseBody<T>(
  body: unknown,
  schema: z.ZodType<T>
) {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return {
      ok: false as const,
      response: badRequest(
        'Dados invalidos.',
        parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || '(root)',
          message: issue.message,
        })),
      ),
    }
  }
  return { ok: true as const, data: parsed.data }
}

export const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .email('Email invalido')
  .transform((value) => value.toLowerCase())

export const passwordSchema = z.string().min(1).max(200)

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nome muito curto').max(120),
  email: emailSchema,
  password: z.string().min(8, 'A senha deve ter ao menos 8 caracteres').max(200),
})

export const changePasswordSchema = z.object({
  currentPassword: passwordSchema,
  newPassword: z.string().min(8, 'A nova senha deve ter ao menos 8 caracteres').max(200),
})
