import { useState, useEffect } from 'react'
import { motion } from 'motion/react'
import { useReducedMotion } from 'motion/react'
import { Lock, ArrowLeft, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'

function validatePasswordPolicy(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'A senha deve ter ao menos 8 caracteres'
  }
  if (password.length > 200) {
    return 'A senha deve ter no maximo 200 caracteres'
  }
  if (!/[a-zA-Z]/.test(password)) {
    return 'A senha deve conter ao menos uma letra'
  }
  if (!/[0-9]/.test(password)) {
    return 'A senha deve conter ao menos um numero'
  }
  return null
}

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const reduce = useReducedMotion()
  const token = searchParams.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tokenValid, setTokenValid] = useState(false)

  useEffect(() => {
    if (!token) {
      setError('Token invalido. Solicite uma nova redefinicao.')
      return
    }
    if (token.length < 20) {
      setError('Token invalido. Solicite uma nova redefinicao.')
      return
    }
    setTokenValid(true)
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!tokenValid) {
      setError('Token invalido ou expirado. Solicite uma nova redefinicao.')
      return
    }

    if (!password || !confirmPassword) {
      setError('Preencha a nova senha e confirme')
      return
    }

    if (password !== confirmPassword) {
      setError('As senhas nao conferem')
      return
    }

    const policyError = validatePasswordPolicy(password)
    if (policyError) {
      setError(policyError)
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(data.error?.message || 'Erro ao redefinir senha')
        return
      }

      setSuccess(true)
    } catch {
      setError('Erro ao comunicar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  if (!tokenValid && !success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory px-4 py-8 lg:py-16">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <Lock className="text-red h-16 w-16" strokeWidth={1.75} />
            <h1 className="font-display text-3xl font-semibold text-noir">Link invalido</h1>
            <p className="mt-2 text-sm text-stone-mid">
              O link de redefinicao e invalido ou expirou.
            </p>
          </div>
          <p className="mt-6 text-center text-[11px] text-stone-mid">
            <a href="/forgot-password" className="text-gold hover:underline font-medium ml-1">
              Solicitar novo link
            </a>
          </p>
          <p className="mt-3 text-center text-[11px] text-stone-mid">
            <a href="/" className="text-gold hover:underline flex items-center justify-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Voltar para a loja
            </a>
          </p>
        </motion.div>
      </div>
    )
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
            Nova senha
          </h1>
          <p className="mt-2 text-sm text-stone-mid">
            Crie uma nova senha para sua conta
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
              <span className="text-sm font-medium text-green">
                Senha redefinida com sucesso!
              </span>
            </motion.div>
          )}

          {!success && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-noir mb-1.5">
                  Nova senha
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
                    placeholder="Nova senha"
                    autoComplete="new-password"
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

              <div className="relative">
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-noir mb-1.5">
                  Confirmar nova senha
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-mid" strokeWidth={1.75} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    className={cn(
                      'w-full px-4 py-3 pl-10 pr-12 rounded-xl border border-gold/20 bg-white/50 text-noir placeholder-stone-mid',
                      'transition-all duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none',
                      'disabled:opacity-50 disabled:cursor-not-allowed'
                    )}
                    placeholder="Confirme a nova senha"
                    autoComplete="new-password"
                    required
                  />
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
                {loading ? 'Redefinindo...' : 'Redefinir senha'}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-[11px] text-stone-mid">
            Lembrou a senha?{' '}
            <a href="/login" className="text-gold hover:underline font-medium ml-1">
              Fazer login
            </a>
          </p>

          <p className="mt-3 text-center text-[11px] text-stone-mid">
            <a href="/" className="text-gold hover:underline flex items-center justify-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Voltar para a loja
            </a>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
