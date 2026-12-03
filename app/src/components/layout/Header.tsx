import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Heart, LogIn, LogOut, Menu, Moon, Search, ShoppingBag, Sun } from 'lucide-react'
import { NAV_LINKS } from '@/config/navigation'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { useThemeStore } from '@/stores/theme'
import { cn } from '@/utils/cn'
import { SearchOverlay } from './SearchOverlay'
import { MobileMenu } from './MobileMenu'

export function Header({ className }: { className?: string }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const cartCount = useCartStore((s) => s.count())
  const setCartOpen = useCartStore((s) => s.setOpen)
  const favCount = useFavoritesStore((s) => s.ids.length)
  const { theme, toggle } = useThemeStore()
  const navigate = useNavigate()
  const auth = useAppStore((s) => s.auth)
  const storeConfig = useAppStore((s) => s.storeConfig)

  return (
    <>
      <header
        className={cn("fixed inset-x-0 top-0 z-50 [padding-top:env(safe-area-inset-top)]", className)}
      >
        <div className="mx-auto flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div
            className={cn(
              'flex w-full items-center justify-between gap-3 rounded-xl border border-gold/15 bg-white/60 px-3 py-2 shadow-sm backdrop-blur-md dark:bg-noir-2/80 dark:border-gold/20',
            )}
          >
            <Link
              to="/"
              className="group flex items-center gap-2"
              aria-label={`${storeConfig.name || STORE.name} — Início`}
            >
              {storeConfig.logo || STORE.logo && (
                <img
                  src={storeConfig.logo || STORE.logo}
                  alt={storeConfig.name || STORE.name}
                  className="h-8 w-auto"
                />
              )}
              <span className="hidden sm:flex-col sm:flex">
                <span className="font-display text-sm leading-none font-semibold tracking-wide text-noir dark:text-ivory">
                  {storeConfig.name || STORE.name}
                </span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-full px-3 py-1.5 text-[12px] font-medium tracking-wide transition-colors',
                      isActive
                        ? 'text-gold dark:text-gold-light'
                        : 'text-stone-mid hover:text-noir dark:text-stone-soft dark:hover:text-ivory',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-gold/10 hover:text-gold dark:text-stone-soft"
                aria-label="Pesquisar produtos"
              >
                <Search className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={toggle}
                className="hidden h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-gold/10 hover:text-gold sm:flex dark:text-stone-soft"
                aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" strokeWidth={1.75} /> : <Moon className="h-4 w-4" strokeWidth={1.75} />}
              </button>
              <button
                type="button"
                onClick={() => navigate('/favoritos')}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-gold/10 hover:text-gold dark:text-stone-soft"
                aria-label={`Favoritos (${favCount})`}
              >
                <Heart className="h-4 w-4" strokeWidth={1.75} />
                {favCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-3 min-w-3 items-center justify-center rounded-full bg-gold px-1 text-[8px] font-bold text-noir">
                    {favCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative hidden lg:flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-gold/10 hover:text-gold dark:text-stone-soft"
                aria-label={`Carrinho (${cartCount})`}
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
                {cartCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-3 min-w-3 items-center justify-center rounded-full bg-gold px-1 text-[8px] font-bold text-noir">
                    {cartCount}
                  </span>
                )}
              </button>
              {auth.user ? (
                <button
                  type="button"
                  onClick={() => {
                    void useAppStore.getState().logout().then(() => navigate('/'))
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-red/10 hover:text-red lg:h-10 lg:w-10 dark:text-stone-soft"
                  aria-label="Sair da conta"
                  title={`Sair (${auth.user.name})`}
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 dark:text-stone-soft"
                  aria-label="Entrar ou criar conta"
                  title="Entrar"
                >
                  <LogIn className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-gold/10 hover:text-gold lg:hidden dark:text-stone-soft"
                aria-label="Abrir menu"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
      </AnimatePresence>
    </>
  )
}
            <Link
              to="/"
              className="group flex items-center gap-3"
              aria-label={`${storeConfig.name || STORE.name} — Início`}
            >
              {storeConfig.logo || STORE.logo && (
                <img
                  src={storeConfig.logo || STORE.logo}
                  alt={storeConfig.name || STORE.name}
                  className="h-9 w-auto transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <span className="hidden flex-col sm:flex">
                <span className="font-display text-lg leading-none font-semibold tracking-wide text-noir dark:text-ivory">
                  {storeConfig.name || STORE.name}
                </span>
                <span className="text-[9px] font-medium tracking-[0.3em] text-gold uppercase">
                  Joias · Perfumes
                </span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-full px-3.5 py-2 text-[13px] font-medium tracking-wide transition-all duration-300',
                      isActive
                        ? 'text-gold dark:text-gold-light'
                        : 'text-stone-mid hover:text-noir dark:text-stone-soft dark:hover:text-ivory',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-all duration-300 hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 dark:text-stone-soft"
                aria-label="Pesquisar produtos"
              >
                <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={toggle}
                className="hidden h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-all duration-300 hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 sm:flex dark:text-stone-soft"
                aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              >
                {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} /> : <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} />}
              </button>
              <button
                type="button"
                onClick={() => navigate('/favoritos')}
                className="relative flex h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-all duration-300 hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 dark:text-stone-soft"
                aria-label={`Favoritos (${favCount})`}
              >
                <Heart className="h-[18px] w-[18px]" strokeWidth={1.75} />
                {favCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-noir">
                    {favCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative hidden lg:flex h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-all duration-300 hover:bg-gold/10 hover:text-gold dark:text-stone-soft"
                aria-label={`Carrinho (${cartCount})`}
              >
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-noir"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              {auth.user ? (
                <button
                  type="button"
                  onClick={() => {
                    void useAppStore.getState().logout().then(() => navigate('/'))
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-all duration-300 hover:bg-red/10 hover:text-red lg:h-10 lg:w-10 dark:text-stone-soft"
                  aria-label="Sair da conta"
                  title={`Sair (${auth.user.name})`}
                >
                  <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-all duration-300 hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 dark:text-stone-soft"
                  aria-label="Entrar ou criar conta"
                  title="Entrar"
                >
                  <LogIn className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-all duration-300 hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 lg:hidden dark:text-stone-soft"
                aria-label="Abrir menu"
              >
                <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
      </AnimatePresence>
    </>
  )
}