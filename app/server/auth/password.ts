import { pbkdf2, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const pbkdf2Async = promisify(pbkdf2)

/**
 * Hash de senha, lado servidor.
 *
 * Decisao (medida neste ambiente, Node 22):
 * - PBKDF2-SHA256 via node:crypto: 16ms em 100k iteracoes, 88ms em 600k.
 * - bcryptjs (JS puro, ja instalado): 60ms no cost 10, 240ms no cost 12.
 *
 * Optamos por PBKDF2-SHA256 a 210.000 iteracoes porque:
 * 1. nao adiciona dependencia;
 * 2. e nativo (node:crypto), nao JS puro -- importante em serverless onde o
 *    tempo de CPU e_orcamento;
 * 3. mantem o formato `PBKDF2$<iters>$<saltHex>$<hashHex>` que o cliente ja
 *    usava, entao hashes legados de 100k continuam verificaveis.
 *
 * As iteracoes ficam gravadas DENTRO do hash. O verificador le o numero do
 * proprio hash em vez de assumir um valor fixo, o que permite elevar o custo
 * no futuro sem invalidar os hashes existentes, e impede que um hash gravado
 * com iteracoes baixas seja aceito silenciosamente.
 */

export const PBKDF2_ITERATIONS = 210_000

/**
 * Piso de iteracoes aceito na verificacao. Hashes gravados com menos que isto
 * sao rejeitados: um `users.password_hash` adulterado para 1 iteracao
 * transformaria a verificacao de senha em uma comparacao trivial.
 */
export const PBKDF2_MIN_ITERATIONS = 100_000

const KEY_LENGTH_BYTES = 32
const SALT_LENGTH_BYTES = 16

/**
 * Gera `PBKDF2$<iters>$<saltHex>$<hashHex>` para a senha informada.
 * A senha em texto puro nunca e persistida nem retorna daqui.
 */
export async function hashPassword(password: string): Promise<string> {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Senha invalida')
  }
  if (password.length > 1024) {
    throw new Error('Senha excede o tamanho maximo')
  }

  const salt = randomBytes(SALT_LENGTH_BYTES)
  const derived = await derive(password, salt, PBKDF2_ITERATIONS)

  return `PBKDF2$${PBKDF2_ITERATIONS}$${salt.toString('hex')}$${derived.toString('hex')}`
}

export interface VerifyResult {
  valid: boolean
  /** `true` quando o hash e valido mas foi gerado com custo inferior ao atual. */
  needsRehash: boolean
}

/**
 * Verifica a senha contra o hash armazenado.
 *
 * A comparacao final usa `timingSafeEqual`, nunca `===`: o operador de
 * igualdade comum encerra a comparacao no primeiro byte diferente, o que vaza
 * informacao sobre o hash por tempo.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<VerifyResult> {
  const invalid: VerifyResult = { valid: false, needsRehash: false }

  if (typeof password !== 'string' || password.length === 0) return invalid
  if (typeof storedHash !== 'string' || storedHash.length === 0) return invalid

  const parts = storedHash.split('$')
  if (parts.length !== 4) return invalid

  const [algorithm, iterationsRaw, saltHex, hashHex] = parts
  if (algorithm !== 'PBKDF2') return invalid

  const iterations = Number(iterationsRaw)
  if (!Number.isSafeInteger(iterations) || iterations < PBKDF2_MIN_ITERATIONS) return invalid
  if (!/^[0-9a-f]+$/i.test(saltHex ?? '') || !/^[0-9a-f]+$/i.test(hashHex ?? '')) return invalid

  const salt = Buffer.from(saltHex!, 'hex')
  const expected = Buffer.from(hashHex!, 'hex')
  if (salt.length === 0 || expected.length !== KEY_LENGTH_BYTES) return invalid

  const actual = await derive(password, salt, iterations)

  if (actual.length !== expected.length) return invalid
  if (!timingSafeEqual(actual, expected)) return invalid

  return { valid: true, needsRehash: iterations < PBKDF2_ITERATIONS }
}

/**
 * Gera hash de uma senha nova. Existe para utilitarios de administracao
 * (seed, CLI). Nao deve ser usado para comparar senha com hash.
 */
export async function derive(password: string, salt: Buffer, iterations: number): Promise<Buffer> {
  const key = await pbkdf2Async(password, salt, iterations, KEY_LENGTH_BYTES, 'sha256')
  return key
}

/**
 * Hash deterministico para o qual podemos gerar entradas de teste sem
 * depender de aleatoriedade. `null` quando a senha nao passa na politica.
 */
export function validatePasswordPolicy(password: unknown): string | null {
  if (typeof password !== 'string') return 'Senha invalida'
  if (password.length < 8) return 'A senha deve ter ao menos 8 caracteres'
  if (password.length > 200) return 'A senha deve ter no maximo 200 caracteres'
  if (!/[a-zA-Z]/.test(password)) return 'A senha deve conter ao menos uma letra'
  if (!/[0-9]/.test(password)) return 'A senha deve conter ao menos um numero'
  return null
}
