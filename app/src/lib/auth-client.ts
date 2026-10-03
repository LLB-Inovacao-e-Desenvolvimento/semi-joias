/**
 * Cliente HTTP de autenticacao.
 *
 * Este e o UNICO lugar do frontend que fala com `/api/auth`. Nao ha token aqui:
 * o navegador envia o cookie HttpOnly sozinho, e nao ha como o JavaScript
 * le-lo. Nao ha `Authorization` header, porque um header seria legivel por
 * script e, portanto, exfiltravel por XSS.
 *
 * `credentials: 'include'` e obrigatorio. Sem ele, o fetch ignora o cookie em
 * requisicoes cross-origin; como a API esta na mesma origem, o navegador
 * envia por padrao, mas a opcao explicita evita que uma futura mudanca de host
 * quebre a sessao silenciosamente.
 */

export interface SessionUser {
  id: string
  email: string
  name: string
  role: 'user' | 'admin'
  active: boolean
}

export interface SessionResponse {
  authenticated: boolean
  user: SessionUser | null
  expiresAt?: string
}

/** Erro de API com o codigo do servidor, para decisoes no chamador. */
export class AuthError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'AuthError'
    this.status = status
    this.code = code
  }
}

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  let response: Response

  try {
    response = await fetch(input, {
      ...init,
      credentials: 'include',
      headers: {
        ...(init?.body ? { 'content-type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new AuthError(0, 'network_error', 'Nao foi possivel falar com o servidor.')
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: { code?: string; message?: string } }
    | null

  if (!response.ok) {
    throw new AuthError(
      response.status,
      payload?.error?.code ?? 'unknown_error',
      payload?.error?.message ?? 'Erro inesperado. Tente novamente.',
    )
  }

  return payload as T
}

export async function login(email: string, password: string): Promise<SessionUser> {
  const data = await request<{ user: SessionUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  return data.user
}

export async function register(name: string, email: string, password: string): Promise<SessionUser> {
  const data = await request<{ user: SessionUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  })
  return data.user
}

export async function logout(): Promise<void> {
  await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
}

/**
 * Descobre o estado de autenticacao no servidor.
 *
 * Substitui a leitura de `localStorage`. O que a tela decide exibir passa a
 * refletir `sessions JOIN users`, e nao o que o navegador decidiu lembrar.
 *
 * Nao lanca em caso de falha de rede: um erro aqui significaria que a UI
 * ficaria sem saber o estado da sessao. Retorna `null` (deslogado) e deixa a
 * navegacao reagir ao proximo evento.
 */
export async function fetchSession(): Promise<SessionUser | null> {
  try {
    const data = await request<SessionResponse>('/api/auth/session', { method: 'GET' })
    return data.authenticated ? data.user : null
  } catch {
    return null
  }
}

/**
 * Troca a senha. Resolve apenas depois do `UPDATE` no banco.
 *
 * Lanca `AuthError` com `code: 'invalid_current_password'` ou
 * `'weak_password'`, que a tela usa para mostrar a mensagem correta.
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await request<{ ok: boolean }>('/api/auth/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  })
}

/**
 * Prova de autorizacao server-side, usada pela area admin.
 *
 * Antes de montar a Fase C, esta chamada e o que separa "o navegador mostra a
 * tela de admin" de "o servidor autorizou a operacao". Um 403 aqui significa
 * que o role no banco nao e `admin`, independentemente do que estiver no
 * localStorage.
 */
export async function verifyAdminAccess(): Promise<SessionUser | null> {
  try {
    const data = await request<{ authorized: boolean; user: SessionUser }>('/api/admin/session', {
      method: 'GET',
    })
    return data.authorized ? data.user : null
  } catch (error) {
    if (error instanceof AuthError && (error.status === 401 || error.status === 403)) return null
    throw error
  }
}
