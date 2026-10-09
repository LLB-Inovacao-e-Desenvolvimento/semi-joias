import { getServerEnv } from '../env.js'

/**
 * Serializacao e leitura do cookie de sessao.
 *
 * Atributos, e o motivo de cada um:
 *
 * - `HttpOnly`: sem JavaScript le o valor. Isso fecha o vetor de XSS -> roubo
 *   de sessao, que antes bastava `localStorage.getItem('joias-auth-token')`.
 * - `SameSite=Lax`: o cookie nao acompanha POST/PUT/DELETE originados de
 *   outro site. Como toda mutacao e POST ou DELETE, isso e a defesa CSRF
 *   descrita em `csrf.ts` -- sem token e sem checagem de Origin.
 * - `Secure`: obrigatorio em producao. Sem isso o cookie trafega em claro e
 *   qualquer rede intermediaria o captura.
 * - `Path=/`: a sessao vale para a aplicacao inteira, nao apenas para `/api`.
 * - `Max-Age`: coerente com `sessions.expires_at`. Se os dois divergirem, o
 *   navegador pode manter um cookie que o servidor ja considera expirado
 *   (inconveniente) ou descartar antes (falha de login).
 *
 * Sem `Domain`: mantem o cookie no host exato, o que impede que um subdominio
 * malicioso o receba.
 */

export const SESSION_COOKIE_NAME = 'joias_session'

/** Caminho do cookie ao limpar. Precisa bater com o do `set`. */
const COOKIE_PATH = '/'

export function sessionCookieMaxAgeSeconds(): number {
  const { SESSION_TTL_HOURS } = getServerEnv()
  return SESSION_TTL_HOURS * 60 * 60
}

export function isSecureCookies(): boolean {
  return getServerEnv().NODE_ENV === 'production'
}

/**
 * Monta o header `Set-Cookie` que entrega o token ao navegador.
 *
 * Este e o unico lugar do sistema onde o token em texto puro e escrito. O
 * valor devolvido por `createSession` volta ao cliente aqui e em nenhum outro
 * lugar.
 */
export function buildSessionCookie(token: string, maxAgeSeconds: number): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    `Path=${COOKIE_PATH}`,
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
    'SameSite=Lax',
  ]
  if (isSecureCookies()) parts.push('Secure')
  return parts.join('; ')
}

/**
 * Header `Set-Cookie` que apaga a sessao no navegador.
 *
 * `Max-Age=0` e `Expires` no passado sao as duas vias: navegadores antigos
 * respeitam uma, os novos respeitam a outra.
 */
export function buildClearedSessionCookie(): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    `Path=${COOKIE_PATH}`,
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    'HttpOnly',
    'SameSite=Lax',
  ]
  if (isSecureCookies()) parts.push('Secure')
  return parts.join('; ')
}

/**
 * Extrai o token do cookie do request.
 *
 * Faz parsing manual em vez de usar um helper porque o formato e trivial e
 * controlado por nos, e porque `request.cookies` nao existe no runtime padrao
 * de Vercel Functions. Retorna `null` para qualquer ausencia ou malformacao,
 * e o chamador trata `null` como "sem sessao" -- nunca como erro.
 */
export function readSessionCookie(request: Request): string | null {
  const header = request.headers.get('cookie')
  if (!header) return null

  for (const chunk of header.split(';')) {
    const separator = chunk.indexOf('=')
    if (separator === -1) continue

    const name = chunk.slice(0, separator).trim()
    if (name !== SESSION_COOKIE_NAME) continue

    const value = chunk.slice(separator + 1).trim()
    if (!value) return null

    try {
      return decodeURIComponent(value)
    } catch {
      // Valor com percent-encoding invalido: trata como ausencia, sem revelar
      // o motivo ao cliente.
      return null
    }
  }

  return null
}
