import { useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, Mail, ArrowLeft } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppStore } from '@/stores/app'
import { AuthError } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'

/**
 * Tela de login unica para cliente e administrador.
 *
 * Antes, a tela decidia o que voce era pelo texto do campo de email: uma
 * variavel `VITE_*` de e-mail administrativo, mais dois literais, escolhiam
 * entre `loginAdmin` e `loginUser`. Essa distincao nao tem mais motivo de
 * existir -- ha um endpoint, e ele olha `users.role` no banco. Se o email
 * existir com `role = 'admin'`, o servidor devolve um cookie de admin; caso
 * contrario, um cookie de cliente. O cliente nao participa da decisao.
 *
 * Consequencia pratica: as duas variaveis `VITE_ADMIN_*` sairam do produto.
 * Com elas saiu o hash de senha que o Vite substituia no bundle (S-04).
 */
export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const reduce = useReducedMotion()
  const { loginWithPassword, auth } = useAppStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (auth.user) {
      const from = (location.state as any)?.from?.pathname || '/catalogo'
      navigate(auth.isAdmin ? '/admin' : from, { replace: true })
    }
  }, [auth.user, auth.isAdmin, navigate, location])

  const from = (location.state as any)?.from?.pathname || '/catalogo'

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
      // `user.role` vem da resposta do servidor. O redirecionamento abaixo e
      // apenas navegacao; quem autorizou foi o endpoint.
      const user = await loginWithPassword(email.trim(), password)
      setSuccess(true)
      setTimeout(() => navigate(user.role === 'admin' ? '/admin' : from, { replace: true }), 600)
    } catch (err) {
      if (err instanceof AuthError) setError(err.message)
      else setError('Erro ao fazer login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory px-4 py-8 lg:py-16">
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
            <Lock className="text-gold h-8 w-8" strokeWidth={1.75} />
          </motion.div>
          <h1 className="font-display text-3xl font-semibold text-noir">
            Entrar na sua conta
          </h1>
          <p className="mt-2 text-sm text-stone-mid">
            Acesse sua conta para continuar comprando
          </p>
        </div>

        <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-gold/15 p-6 shadow-[0_10px_40px_rgba(13,13,13,0.08)]">
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 flex items-center gap-2 rounded-xl bg-green/10 border border-green/30 p-3 text-green"
            >
              <CheckCircle className="text-green h-5 w-5" strokeWidth={2} />
              <span className="text-sm font-medium text-green">Login realizado! Redirecionando...</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-noir mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-mid" strokeWidth={1.75} />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className={cn(
                    'w-full px-4 py-3 pl-10 rounded-xl border border-gold/20 bg-white/50 text-noir placeholder-stone-mid',
                    'transition-all duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  placeholder="seu@email.com"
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
                <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-mid" strokeWidth={1.75} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className={cn(
                    'w-full px-4 py-3 pl-10 pr-12 rounded-xl border border-gold/20 bg-white/50 text-noir placeholder-stone-mid',
                    'transition-all duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  placeholder="Sua senha"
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
                <AlertCircle className="text-red h-5 w-5 flex-shrink-0" strokeWidth={2} />
                <span className="text-sm">{error}</span>
              </motion.div>
            )}

            <Button type="submit" className="w-full py-3" disabled={loading} loading={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>

          <p className="mt-4 text-center text-[11px] text-stone-mid">
            Não tem conta?{' '}
            <a href="/register" className="text-gold hover:underline font-medium ml-1">Criar conta</a>
          </p>
          <p className="mt-2 text-center text-[11px] text-stone-mid">
            Esqueceu a senha?{' '}
            <a href="/forgot-password" className="text-gold hover:underline font-medium ml-1">Redefinir senha</a>
          </p>

          <p className="mt-3 text-center text-[11px] text-stone-soft">
            É o administrador da loja? Use o mesmo formulário. A senha do admin é definida por
            <code className="px-1 bg-gold/10 rounded text-gold"> npm run db:seed:admin</code> no servidor, sem valor padrão no produto.
          </p>
        </div>

        <p className="mt-6 text-center text-[11px] text-stone-mid">
          <a href="/" className="text-gold hover:underline flex items-center justify-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Voltar para a loja
          </a>
        </p>
      </motion.div>
    </div>
  )
}
