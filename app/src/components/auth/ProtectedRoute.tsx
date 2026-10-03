import { Navigate, useLocation, Outlet } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { useAppStore } from '@/stores/app'

/**
 * Controle de navegacao. NAO e controle de seguranca.
 *
 * Este arquivo decide qual tela mostrar. Quem decide o que pode ser feito e o
 * servidor, em `requireAdmin` / `requireSession`, lendo `sessions JOIN users`.
 *
 * A distincao e o ponto inteiro da Fase B. No modelo anterior, estas rotas
 * eram a barreira: bastava escrever `localStorage.joias-app = {auth:{user:{role:
 * 'admin'}}}` ou abrir o console e chamar `useAppStore.setState(...)` para
 * entrar em `/admin`. Hoje o mesmo truque pode abrir uma tela, mas nenhuma
 * requisicao a `/api/admin/*` passa: o cookie nao existe, ou existe sem o
 * `role` correspondente no banco.
 *
 * `hydrateSession` e quem popula `auth`, e ele le `/api/auth/session`. Como o
 * cookie e HttpOnly, nao existe caminho no cliente para fabricar a sessao.
 */

function useSessionReady(): boolean {
  const { auth, hydrateSession, hydrateStoreConfig, hydrateCatalog } = useAppStore()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    void hydrateSession()
    void hydrateStoreConfig()
    void hydrateCatalog()
  }, [hydrateSession, hydrateStoreConfig, hydrateCatalog])

  return !auth.loading
}

export function ProtectedRoute() {
  const { auth } = useAppStore()
  const location = useLocation()
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/catalogo'
  const ready = useSessionReady()

  // Enquanto a consulta ao servidor nao responde, espera. Sem isso, um F5
  // geraria um redirect para /login antes do servidor ter chance de dizer que
  // a sessao continua valida.
  if (!ready) return null

  if (!auth.user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  void from
  return <Outlet />
}

export function AdminRoute() {
  const { auth, verifyAdminAccess } = useAppStore()
  const location = useLocation()
  const ready = useSessionReady()
  const checked = useRef(false)

  useEffect(() => {
    if (!ready || !auth.user || !auth.isAdmin) return
    if (checked.current) return
    checked.current = true
    void verifyAdminAccess()
  }, [ready, auth.user, auth.isAdmin, verifyAdminAccess])

  if (!ready) return null

  if (!auth.user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Checagem de UX. A autorizacao real ja foi decidida pelo servidor: um 403
  // em `/api/admin/session` faz `verifyAdminAccess` limpar `auth` e esta rota
  // cair no segundo `if`.
  if (!auth.isAdmin) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { auth } = useAppStore()
  const ready = useSessionReady()

  if (!ready) return null

  if (auth.user) {
    return <Navigate to={auth.isAdmin ? '/admin' : '/catalogo'} replace />
  }

  return <Outlet />
}

export function AuthLayout() {
  useSessionReady()
  return <Outlet />
}

export function RequireAuthOrRegister() {
  const { auth } = useAppStore()
  const ready = useSessionReady()

  if (!ready) return null

  if (!auth.user) {
    return <Navigate to="/register" replace />
  }

  return <Outlet />
}
