import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Home, Grid, Heart, Search, Moon, Sun, ShoppingBag,
  MoreHorizontal, Sparkles, Tag, Info, Mail, MapPin, LogIn, LogOut
} from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { useThemeStore } from '@/stores/theme'
import { cn } from '@/utils/cn'

export function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [moreOpen, setMoreOpen] = useState(false)
  
  const cartCount = useCartStore((s) => s.count())
  const setCartOpen = useCartStore((s) => s.setOpen)
  const favCount = useFavoritesStore((s) => s.ids.length)
  const { theme, toggle } = useThemeStore()
  const auth = useAppStore((s) => s.auth)
  const storeConfig = useAppStore((s) => s.storeConfig)

  const handleLogout = async () => {
    await useAppStore.getState().logout()
    setMoreOpen(false)
    navigate('/')
  }

  const mainTabs = [
    { to: '/', label: 'Início', icon: Home, exact: true },
    { to: '/catalogo', label: 'Catálogo', icon: Grid, exact: false },
    { to: '/favoritos', label: 'Favoritos', icon: Heart, exact: false },
    { to: '/contato', label: 'Contato', icon: Mail, exact: true },
  ]

  const moreItems = [
    { to: '/novidades', label: 'Novidades', icon: Sparkles },
    { to: '/ofertas', label: 'Ofertas', icon: Tag },
    { to: '/sobre', label: 'Sobre', icon: Info },
    { to: '/politica-de-privacidade', label: 'Políticas', icon: MapPin },
  ]

  const isActive = (to: string, exact: boolean) => 
    exact ? location.pathname === to : location.pathname.startsWith(to)

  return (
    <>
      <AnimatePresence>
        {moreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-noir/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {moreOpen && (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed bottom-16 left-0 right-0 z-50 lg:hidden max-h-[70vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções"
          >
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative mx-auto max-w-[1400px] bg-white/95 backdrop-blur-2xl dark:bg-noir-2/95 rounded-t-3xl border-t border-gold/20 shadow-[0_-20px_60px_rgba(13,13,13,0.15)] dark:shadow-[0_-20px_60px_rgba(0,0,0,0.5)] [padding-bottom:env(safe-area-inset-bottom)]"
            >
              <div className="flex h-14 items-center justify-center">
                <div className="h-1 w-10 rounded-full bg-stone-mid/30" />
              </div>
              
              <div className="px-4 pb-6 space-y-4">
                <div className="flex items-center gap-3 px-2">
                  <button
                    onClick={() => { navigate('/catalogo'); setMoreOpen(false); }}
                    className="flex-1 flex items-center justify-center gap-3 rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-sm font-medium text-gold transition-colors hover:bg-gold/20"
                  >
                    <Search className="h-5 w-5" strokeWidth={1.75} />
                    <span>Buscar produtos</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {moreItems.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => { setMoreOpen(false); }}
                      className="flex flex-col items-center gap-2 rounded-2xl border border-gold/15 bg-white/80 px-4 py-4 text-center transition-all duration-300 hover:border-gold/40 hover:bg-gold/5 dark:bg-noir-3/80 dark:hover:border-gold/30"
                    >
                      <item.icon className="h-6 w-6 text-gold" strokeWidth={1.75} />
                      <span className="text-[11px] font-medium text-noir dark:text-ivory">{item.label}</span>
                    </Link>
                  ))}
                </div>

                <div className="border-t border-gold/10 pt-4 space-y-3">
                  <button
                    onClick={toggle}
                    className="flex w-full items-center justify-between gap-4 rounded-xl border border-gold/15 bg-white/80 px-4 py-3 transition-all duration-300 hover:border-gold/30 dark:bg-noir-3/80"
                  >
                    <div className="flex items-center gap-3">
                      {theme === 'dark' ? (
                        <Sun className="h-5 w-5 text-gold" strokeWidth={1.75} />
                      ) : (
                        <Moon className="h-5 w-5 text-gold" strokeWidth={1.75} />
                      )}
                      <span className="font-medium text-noir dark:text-ivory">
                        {theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={() => { setCartOpen(true); setMoreOpen(false); }}
                    className="flex w-full items-center justify-between gap-4 rounded-xl border border-gold/15 bg-white/80 px-4 py-3 transition-all duration-300 hover:border-gold/30 dark:bg-noir-3/80"
                  >
                    <div className="flex items-center gap-3">
                      <ShoppingBag className="h-5 w-5 text-gold" strokeWidth={1.75} />
                      <span className="font-medium text-noir dark:text-ivory">Carrinho</span>
                    </div>
                    {cartCount > 0 && (
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-gold px-2 text-[10px] font-bold text-noir">
                        {cartCount > 99 ? '99+' : cartCount}
                      </span>
                    )}
                  </button>

                  {auth.user ? (
                    <button
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center justify-between gap-4 rounded-xl border border-red/20 bg-red/5 px-4 py-3 transition-all duration-300 hover:bg-red/10 dark:bg-red/10"
                    >
                      <div className="flex items-center gap-3">
                        <LogOut className="h-5 w-5 text-red" strokeWidth={1.75} />
                        <span className="font-medium text-red">Sair da conta</span>
                      </div>
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setMoreOpen(false)}
                      className="flex w-full items-center justify-between gap-4 rounded-xl border border-gold/15 bg-gold/10 px-4 py-3 transition-all duration-300 hover:border-gold/30 dark:bg-gold/10"
                    >
                      <div className="flex items-center gap-3">
                        <LogIn className="h-5 w-5 text-gold" strokeWidth={1.75} />
                        <span className="font-medium text-noir dark:text-ivory">Entrar ou criar conta</span>
                      </div>
                    </Link>
                  )}
                </div>

                <p className="text-center text-[10px] tracking-[0.3em] text-gold/60 uppercase">
                  {storeConfig.slogan || STORE.slogan}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <nav
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden [padding-bottom:env(safe-area-inset-bottom)]"
        aria-label="Navegação principal mobile"
      >
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-[1400px] px-2"
        >
          <div className="relative">
            <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl dark:bg-noir-2/85 rounded-2xl border border-gold/20 shadow-[0_-10px_40px_rgba(13,13,13,0.08)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.4)]" />
            
            <div className="relative flex h-16 items-center justify-between px-2">
              {mainTabs.map((item) => {
                const active = isActive(item.to, item.exact)
                const Icon = item.icon
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'relative flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                      active
                        ? 'text-gold'
                        : 'text-stone-mid hover:text-noir dark:hover:text-ivory'
                    )}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span
                      className={cn(
                        'absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-0.5 w-0 rounded-full bg-gold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                        active ? 'w-10' : 'opacity-0'
                      )}
                      aria-hidden="true"
                    />
                    <motion.span
                      initial={reduce ? false : { scale: active ? 1 : 0.9 }}
                      animate={{ scale: active ? 1.08 : 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      className="flex items-center justify-center"
                    >
                      <Icon className={cn('h-5.5 w-5.5', active ? 'stroke-[2.5]' : 'stroke-2')} strokeWidth={1.75} />
                    </motion.span>
                    <motion.span
                      initial={reduce ? false : { opacity: active ? 1 : 0, y: active ? 0 : 4 }}
                      animate={{ opacity: active ? 1 : 0, y: active ? 0 : 4 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="text-[10px] font-medium tracking-wide whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                    {item.label === 'Favoritos' && favCount > 0 && (
                      <motion.span
                        key={favCount}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[8px] font-bold text-noir"
                      >
                        {favCount > 9 ? '9+' : favCount}
                      </motion.span>
                    )}
                  </Link>
                )
              })}

              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                className={cn(
                  'relative flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                  'text-stone-mid hover:text-gold dark:hover:text-gold'
                )}
                aria-label="Mais opções"
                aria-expanded={moreOpen}
              >
                <motion.span
                  animate={moreOpen ? { rotate: 90 } : { rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                  className="flex items-center justify-center"
                >
                  <MoreHorizontal className="h-5.5 w-5.5" strokeWidth={2} />
                </motion.span>
                <motion.span
                  initial={reduce ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: 0.1 }}
                  className="text-[10px] font-medium tracking-wide whitespace-nowrap"
                >
                  Mais
                </motion.span>
              </button>
            </div>
          </div>
        </motion.div>
      </nav>
    </>
  )
}