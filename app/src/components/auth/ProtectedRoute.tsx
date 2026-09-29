import { Navigate, useLocation, Outlet } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppStore } from '@/stores/app'

export function ProtectedRoute() {
  const { auth, loginUser } = useAppStore()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/catalogo'

  useEffect(() => {
    const token = localStorage.getItem('joias-auth-token')
    const userStr = localStorage.getItem('joias-auth-user')
    if (token && userStr && !auth.user) {
      try {
        const user = JSON.parse(userStr)
        useAppStore.setState({ auth: { user, token, isAdmin: user.role === 'admin' } })
      } catch {}
    }
  }, [])

  if (!auth.user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

export function AdminRoute() {
  const { auth } = useAppStore()
  const location = useLocation()

  if (!auth.user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!auth.isAdmin) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { auth } = useAppStore()

  if (auth.user) {
    return <Navigate to={auth.isAdmin ? '/admin' : '/catalogo'} replace />
  }

  return <Outlet />
}

export function AuthLayout() {
  const { auth } = useAppStore()

  useEffect(() => {
    const token = localStorage.getItem('joias-auth-token')
    const userStr = localStorage.getItem('joias-auth-user')
    if (token && userStr && !auth.user) {
      try {
        const user = JSON.parse(userStr)
        useAppStore.setState({ auth: { user, token, isAdmin: user.role === 'admin' } })
      } catch {}
    }
  }, [])

  return <Outlet />
}

export function RequireAuthOrRegister() {
  const { auth } = useAppStore()

  useEffect(() => {
    const token = localStorage.getItem('joias-auth-token')
    const userStr = localStorage.getItem('joias-auth-user')
    if (token && userStr && !auth.user) {
      try {
        const user = JSON.parse(userStr)
        useAppStore.setState({ auth: { user, token, isAdmin: user.role === 'admin' } })
      } catch {}
    }
  }, [])

  if (!auth.user) {
    return <Navigate to="/register" replace />
  }

  return <Outlet />
}