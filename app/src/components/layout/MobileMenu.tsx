import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { LogIn, LogOut, X } from 'lucide-react'
import { NAV_LINKS } from '@/config/navigation'
import { useAppStore } from '@/stores/app'

interface MobileMenuProps {
  onClose: () => void
}

export function MobileMenu({ onClose }: MobileMenuProps) {
  const navigate = useNavigate()
  const auth = useAppStore((s) => s.auth)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const handleLogout = async () => {
    await useAppStore.getState().logout()
    onClose()
    navigate('/')
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[60] bg-noir/80 backdrop-blur-3xl lg:hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Menu de navegação"
    >
      <div
        className="flex h-full flex-col px-6 pt-5 [padding-top:calc(env(safe-area-inset-top)+1.25rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="font-display text-lg font-semibold text-ivory">
            Menu
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-ivory transition-colors hover:border-gold hover:text-gold"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="mt-10 flex flex-col gap-1" aria-label="Menu mobile">
          {NAV_LINKS.map((link, i) => (
            <motion.div
              key={link.to}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * i, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <Link
                to={link.to}
                onClick={onClose}
                className="group flex items-center justify-between border-b border-white/10 py-4"
              >
                <span className="font-display text-2xl text-ivory transition-colors group-hover:text-gold">
                  {link.label}
                </span>
                <span className="text-gold opacity-0 transition-opacity group-hover:opacity-100">→</span>
              </Link>
            </motion.div>
          ))}
        </nav>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-auto pb-10 [padding-bottom:calc(env(safe-area-inset-bottom)+2.5rem)]"
        >
          {auth.user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red/30 bg-red/10 px-4 py-3 text-sm font-medium text-red transition-colors hover:bg-red/20"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
              Sair da conta
            </button>
          ) : (
            <Link
              to="/login"
              onClick={onClose}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm font-medium text-gold transition-colors hover:bg-gold/20"
            >
              <LogIn className="h-4 w-4" strokeWidth={1.75} />
              Entrar ou criar conta
            </Link>
          )}
          <p className="text-center text-[11px] tracking-[0.3em] text-white/40 uppercase">
            Elegância que acompanha você
          </p>
        </motion.div>
      </div>
    </motion.div>
  )
}