import { Link, useLocation } from 'react-router-dom'
import { Home, Grid, Heart, Mail } from 'lucide-react'
import { cn } from '@/utils/cn'

export function BottomNav() {
  const location = useLocation()

  const tabs = [
    { to: '/', label: 'Início', icon: Home, exact: true },
    { to: '/catalogo', label: 'Catálogo', icon: Grid },
    { to: '/favoritos', label: 'Favoritos', icon: Heart },
    { to: '/contato', label: 'Contato', icon: Mail },
  ]

  const isActive = (to: string, exact?: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to)

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden [padding-bottom:env(safe-area-inset-bottom)]"
      aria-label="Navegação principal mobile"
    >
      <div className="mx-auto max-w-[1400px] px-2">
        <div className="flex h-12 items-center justify-between px-2 rounded-2xl border border-gold/15 bg-white/90 shadow-sm dark:bg-noir-2/90 dark:border-gold/20">
          {tabs.map((item) => {
            const active = isActive(item.to, item.exact)
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-colors',
                  active ? 'bg-gold/10 text-gold' : 'text-stone-mid hover:text-gold dark:hover:text-ivory',
                )}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={cn('h-4 w-4', active ? 'stroke-[2.5]' : 'stroke-2')} strokeWidth={1.75} />
                <span className="text-[9px] font-medium whitespace-nowrap">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
