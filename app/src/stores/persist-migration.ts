/**
 * Migracao do payload persistido do Zustand (`joias-app`).
 *
 * Este e o ponto onde a Fase B fecha o S-03 de verdade. Remover `passwordHash`
 * do tipo `User` impede que *codigo novo* grave o hash, mas nao faz nada com o
 * que ja esta no disco do visitante: o payload antigo, escrito antes da
 * migracao, ainda contem `users[].passwordHash` e um bloco `auth` inteiro.
 *
 * Sem esta passagem, o `persist` faz merge raso (`{...atual, ...doDisco}`) e o
 * `auth` antigo sobrescreve o estado inicial. Um `localStorage` editado a mao
 * com `auth: { isAdmin: true }` voltaria a renderizar como admin.
 *
 * Duas defesas complementares, porque o `migrate` do zustand so roda quando a
 * versao do payload e diferente da atual:
 *
 * 1. `migrate` cobre a migracao real de v0 (payload gravado pela versao
 *    anterior, sem `auth` no tipo e com hash em `users`).
 * 2. `merge` roda em TODA hidratacao e e a fronteira real de seguranca: `auth`
 *    vem sempre do estado em memoria, nunca do disco, e `users` passa pelo
 *    limpador de segredos de forma idempotente.
 */

/** Payload legado gravado antes da Fase B. */
export const LEGACY_PERSIST_VERSION = 0

/** Versao atual do payload persistido. */
export const PERSIST_VERSION = 1

/**
 * Campos que nunca podem sobreviver a uma ida ao disco.
 *
 * Listados explicitamente em vez de usar uma allowlist porque o risco e o
 * oposto: um campo novo acrescentado ao `User` no futuro nasce sendo gravado
 * por padrao, e so e barrado aqui se alguém o declarar.
 */
const FORBIDDEN_USER_KEYS = ['passwordHash'] as const

/**
 * Remove de `auth` e de `users` o que nao pode ser reidratado do disco.
 *
 * Idempotente por construcao: pode ser chamado em `migrate` e de novo em
 * `merge` sem efeito colateral.
 */
export function sanitizePersistedState(persisted: unknown): Record<string, unknown> {
  if (!persisted || typeof persisted !== 'object' || Array.isArray(persisted)) {
    return {}
  }

  const safe: Record<string, unknown> = { ...(persisted as Record<string, unknown>) }

  // A sessao passa a vir de `/api/auth/session`. Um `auth` do disco e sempre
  // lixo: nao corresponde a nenhuma sessao no banco.
  delete safe.auth

  if (Array.isArray(safe.users)) {
    safe.users = safe.users.map(stripUserSecrets)
  }

  // A visualizacao 3D foi removida do produto. Payloads antigos do painel
  // ainda trazem `homepage.hero.enable3D`; descartamos na hidratacao para que
  // nao sobre nenhum residuo da funcionalidade no estado do cliente.
  safe.homepage = stripRemoved3DFlags(safe.homepage)

  return safe
}

function stripRemoved3DFlags(homepage: unknown): unknown {
  if (!homepage || typeof homepage !== 'object' || Array.isArray(homepage)) return homepage
  const config = homepage as Record<string, unknown>
  const hero = config.hero
  if (!hero || typeof hero !== 'object' || Array.isArray(hero)) return config
  const cleanHero = { ...(hero as Record<string, unknown>) }
  delete cleanHero.enable3D
  return { ...config, hero: cleanHero }
}

function stripUserSecrets(entry: unknown): unknown {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry

  const user = { ...(entry as Record<string, unknown>) }
  for (const key of FORBIDDEN_USER_KEYS) {
    delete user[key]
  }
  return user
}

/**
 * Merge usado pelo `persist`.
 *
 * `auth` e fixado no estado atual de proposito. Mesmo que o payload em disco
 * esteja na versao correta e escape do `migrate`, ele nao consegue injetar
 * sessao: a spread vem antes e o `auth` do estado em memoria vem depois.
 */
export function mergePersistedState<T extends { auth?: unknown }>(
  persistedState: unknown,
  currentState: T,
): T {
  const safe = sanitizePersistedState(persistedState) as Partial<T>

  return {
    ...currentState,
    ...safe,
    auth: currentState.auth,
  }
}
