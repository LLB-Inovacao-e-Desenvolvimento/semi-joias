import { useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, Mail, User, UserPlus, ArrowLeft, Shield, Check } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppStore } from '@/stores/app'
import { AuthError } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'

export function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const reduce = useReducedMotion()
  const { registerAndLogin, auth } = useAppStore()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const from = (location.state as any)?.from?.pathname || '/catalogo'

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 8) return 'A senha deve ter pelo menos 8 caracteres'
    if (!/[A-Z]/.test(pwd)) return 'A senha deve conter pelo menos uma letra maiúscula'
    if (!/[a-z]/.test(pwd)) return 'A senha deve conter pelo menos uma letra minúscula'
    if (!/[0-9]/.test(pwd)) return 'A senha deve conter pelo menos um número'
    if (!/[!@#$%^&*]/.test(pwd)) return 'A senha deve conter pelo menos um símbolo (!@#$%^&*)'
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Preencha todos os campos')
      return
    }
    if (password !== confirmPassword) {
      setError('As senhas não conferem')
      return
    }
    const pwdError = validatePassword(password)
    if (pwdError) {
      setError(pwdError)
      return
    }

    setLoading(true)
    try {
      // Registro no servidor. Nao ha mais hash gerado no navegador nem
      // `localStorage`: o endpoint cria a conta, grava o hash em `users` e
      // devolve o cookie HttpOnly. `role` fica `user` no banco e o cliente nao
      // tem como pedir outra coisa.
      await registerAndLogin({ name: name.trim(), email: email.trim().toLowerCase(), password })
      setSuccess(true)
      setTimeout(() => navigate('/catalogo', { replace: true }), 1200)
    } catch (err) {
      if (err instanceof AuthError) setError(err.message)
      else setError('Erro ao criar conta')
    } finally {
      setLoading(false)
    }
  }

  const passwordStrength = (pwd: string) => {
    let score = 0
    if (pwd.length >= 8) score++
    if (/[A-Z]/.test(pwd)) score++
    if (/[a-z]/.test(pwd)) score++
    if (/[0-9]/.test(pwd)) score++
    if (/[!@#$%^&*]/.test(pwd)) score++
    return score
  }

  const strength = passwordStrength(password)
  const strengthLabels = ['Muito fraca', 'Fraca', 'Média', 'Forte', 'Muito forte']
  const strengthColors = ['bg-red', 'bg-orange', 'bg-amber', 'bg-lime', 'bg-green']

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
            <UserPlus className="h-8 w-8 text-gold" strokeWidth={1.75} />
          </motion.div>
          <h1 className="font-display text-3xl font-semibold text-noir">
            Criar Conta
          </h1>
          <p className="mt-2 text-sm text-stone-mid">
            Cadastre-se e comece a comprar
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
              <span className="text-sm font-medium text-green">Conta criada! Redirecionando...</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-noir mb-1.5">
                Nome completo
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-mid" strokeWidth={1.75} />
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e as any)}
                  disabled={loading}
                  className={cn(
                    'w-full px-4 py-3 pl-10 rounded-xl border border-gold/20 bg-white/50 text-noir placeholder-stone-mid',
                    'transition-all duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  placeholder="Seu nome completo"
                  autoComplete="name"
                  autoFocus
                  required
                />
              </div>
            </div>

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
                  placeholder="seu@email.com"
                  autoComplete="email"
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
                  placeholder="Mínimo 8 caracteres"
                  autoComplete="new-password"
                  required
                  minLength={8}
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
{password && (
                <div className="mt-3 space-y-2">
                  <p className="text-[11px] font-medium text-noir dark:text-ivory">Requisitos da senha:</p>
                  <div className="space-y-1.5">
                    {[
                      { test: password.length >= 8, label: 'Mínimo 8 caracteres' },
                      { test: /[A-Z]/.test(password), label: 'Uma letra maiúscula (A-Z)' },
                      { test: /[a-z]/.test(password), label: 'Uma letra minúscula (a-z)' },
                      { test: /[0-9]/.test(password), label: 'Um número (0-9)' },
                      { test: /[!@#$%^&*]/.test(password), label: 'Um símbolo (!@#$%^&*)' },
                    ].map((req, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-center gap-2 text-[11px]"
                      >
                        <motion.span
                          animate={{ 
                            scale: req.test ? 1 : 0.8,
                            rotate: req.test ? 0 : -10,
                          }}
                          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                          className="flex h-4 w-4 items-center justify-center rounded-full border border-current text-[10px]"
                        >
                          {req.test ? <Check className="h-3 w-3" strokeWidth={3} /> : ''}
                        </motion.span>
                        <span className={cn('transition-colors', req.test ? 'text-green dark:text-green' : 'text-stone-mid dark:text-stone-soft')}>
                          {req.label}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                  <div className="h-1.5 rounded-full bg-gold/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(strength / 5) * 100}%` }}
                      className={cn('h-full transition-all duration-300', strengthColors[strength - 1] || 'bg-gold')}
                    />
                  </div>
                  <p className="text-[11px] text-stone-mid">
                    Força: {strengthLabels[strength - 1] || 'Muito fraca'}
                  </p>
                </div>
              )}
            </div>

            <div className="relative">
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-noir mb-1.5">
                Confirmar senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-mid" strokeWidth={1.75} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e as any)}
                  disabled={loading}
                  className={cn(
                    'w-full px-4 py-3 pl-10 pr-12 rounded-xl border border-gold/20 bg-white/50 text-noir placeholder-stone-mid',
                    'transition-all duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  placeholder="Confirme sua senha"
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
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
              {loading ? 'Criando conta...' : 'Criar conta'}
            </Button>
          </form>

          <p className="mt-6 text-center text-[11px] text-stone-mid">
            Já tem conta? <a href="/login" className="text-gold hover:underline font-medium ml-1">Entrar</a>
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