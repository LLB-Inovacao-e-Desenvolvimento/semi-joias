import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Token de sessao opaco.
 *
 * Decisao: token opaco de alta entropia, e nao JWT.
 *
 * Com JWT, quem possui o token carrega dentro dele o proprio `userId` e o
 * proprio `role`. Qualquer parte que aceite esse token -- um proxy, um log de
 * requisicao, um `localStorage` que o frontend insistia em usar -- consegue
 * ler e, em alguns deploys, reescrever as claims. A tabela `sessions` ja
 * existe e da para resolver isso: o servidor guarda o SHA-256 do token e
 * consulta o usuario a cada requisicao. Um vazamento do banco nao permite
 * forjar sessao, porque o atacante tem o hash, nao o token.
 *
 * O token em si so existe em dois lugares: o cookie HttpOnly do navegador e a
 * memoria do processo durante o request que o acabou de gerar.
 */

/** 32 bytes de entropia = 256 bits. Resistente a forca bruta offline. */
const TOKEN_BYTES = 32

/**
 * Gera um token opaco usando a CSPRNG do Node (`randomBytes`), nunca
 * `Math.random()`.
 *
 * `generateToken()` em `src/lib/crypto.ts` usava `Date.now()` +
 * `Math.random()`, que sao previsiveis. Um atacante que conhece o horario
 * aproximado do login reduziria o espaco de busca drasticamente.
 */
export function generateSessionToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url')
}

/** SHA-256 em hex. E o que vai para `sessions.token_hash`. */
export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

/**
 * Comparacao em tempo constante do hash computado com o armazenado.
 * Usada apenas em verificacoes pontuais; o fluxo normal consulta por
 * `token_hash` no indice unico, o que ja e uma comparacao indexada.
 */
export function safeCompareHex(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  if (a.length !== b.length) return false
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
  } catch {
    return false
  }
}
