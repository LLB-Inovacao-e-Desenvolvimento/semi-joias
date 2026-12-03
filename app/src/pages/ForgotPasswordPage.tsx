import { useState } from 'react'
import { motion } from 'motion/react'
import { Mail, ArrowLeft, Lock, CheckCircle, AlertCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/stores/app'
import { AuthError } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import { useReducedMotion } from 'motion/react'

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    if (!email.trim()) {
      setError('Informe seu e-mail')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(data.error?.message || 'Erro ao solicitar redefinicao')
        return
      }

      setSuccess(true)
    } catch {
      setError('Erro ao comunicar com o servidor')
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
            <Mail className="text-gold h-8 w-8" strokeWidth={1.75} />
          </motion.div>
          <h1 className="font-display text-3xl font-semibold text-noir">
            Esqueci minha senha
          </h1>
          <p className="mt-2 text-sm text-stone-mid">
            Informe seu e-mail e enviaremos um link para redefinicao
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
                Link enviado! Verifique seu e-mail.
              </span>
            </motion.div>
          )}

          {!success && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-noir mb-1.5">
                  E-mail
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
                {loading ? 'Enviando...' : 'Enviar link de redefinicao'}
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
