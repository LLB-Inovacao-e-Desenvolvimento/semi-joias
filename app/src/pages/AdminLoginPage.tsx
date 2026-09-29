import { useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, Mail } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'

export function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const reduce = useReducedMotion()
  const { loginAdmin, auth } = useAppStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (auth.user && auth.isAdmin) {
      navigate('/admin', { replace: true })
    }
  }, [auth.user, auth.isAdmin, navigate])

  const from = (location.state as any)?.from?.pathname || '/admin'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    if (!email.trim() || !password.trim()) {
      setError('Preencha email e senha')
      return
    }
    setLoading(true)
    try {
      const result = await loginAdmin(email, password)
      setLoading(false)
      if (result) {
        setSuccess(true)
        setTimeout(() => navigate(from, { replace: true }), 800)
      } else {
        setError('Email ou senha incorretos')
      }
    } catch (err) {
      setLoading(false)
      setError(err instanceof Error ? err.message : 'Erro ao fazer login')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory px-4">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={reduce ? false : { scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.2 }}
            className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 mx-auto mb-6"
          >
            <Lock className="h-8 w-8 text-gold" strokeWidth={1.75} />
          </motion.div>
          <h1 className="font-display text-3xl font-semibold text-noir">
            Área do Administrador
          </h1>
          <p className="mt-2 text-sm text-stone-mid">
            Acesse o painel de gerenciamento da loja
          </p>
        </div>

        <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gold/15 p-6 shadow-[0_10px_40px_rgba(13,13,13,0.08)]">
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 flex items-center gap-2 rounded-xl bg-green/10 border border-green/30 p-3 text-green"
            >
              <CheckCircle className="h-5 w-5 text-green" strokeWidth={2} />
              <span className="text-sm font-medium text-green">Acesso liberado! Redirecionando...</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-noir mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-mid" strokeWidth={1.75} />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e as any)}
                  disabled={loading}
                  className={cn(
                    'w-full px-4 py-3 pl-10 rounded-xl border border-gold/20 bg-white/50 text-noir placeholder-stone-mid',
                    'transition-all duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  placeholder="admin@gmail.com"
                  autoComplete="email"
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="relative">
              <label htmlFor="password" className="block text-sm font-medium text-noir mb-1.5">
                Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-mid" strokeWidth={1.75} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e as any)}
                  disabled={loading}
                  className={cn(
                    'w-full px-4 py-3 pl-10 pr-12 rounded-xl border border-gold/20 bg-white/50 text-noir placeholder-stone-mid',
                    'transition-all duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  placeholder="123admin"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-mid hover:text-gold"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" strokeWidth={1.75} /> : <Eye className="h-5 w-5" strokeWidth={1.75} />}
                </button>
              </div>
            </div>

{error && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 rounded-xl bg-red/10 border border-red/30 p-3 text-red"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0" strokeWidth={2} />
              <span className="text-sm">{error}</span>
            </motion.div>
          )}

            <Button type="submit" className="w-full py-3" disabled={loading} loading={loading}>
              {loading ? 'Verificando...' : 'Entrar no Painel'}
            </Button>
          </form>

          <p className="mt-6 text-center text-[11px] text-stone-mid">
            <a href="/login" className="text-gold hover:underline font-medium">Login de cliente</a>
          </p>
          <p className="mt-3 text-center text-[11px] text-stone-mid">
            <a href="/" className="text-gold hover:underline flex items-center justify-center gap-1">
              Voltar para a loja
            </a>
          </p>
        </div>
      </motion.div>
    </div>
  )
}