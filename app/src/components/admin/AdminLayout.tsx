'use client'

import { Outlet, useLocation, NavLink } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { useState, useEffect } from 'react'
import {
  LayoutDashboard, Package, Users, Image, Home, Tag, ShoppingCart,
  Settings, LogOut, ChevronLeft, ChevronRight, Bell, Search,
  Moon, Sun, Menu, X, User, Shield, Sparkles
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { useThemeStore } from '@/stores/theme'
import { AdminErrorBoundary } from '@/components/admin/AdminErrorBoundary'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'

const ADMIN_MENU = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/admin', desc: 'Visão geral' },
  { key: 'products', label: 'Produtos', icon: Package, href: '/admin/produtos', desc: 'Catálogo' },
  { key: 'categories', label: 'Categorias', icon: Tag, href: '/admin/categorias', desc: 'Organização' },
  { key: 'users', label: 'Usuários', icon: Users, href: '/admin/usuarios', desc: 'Clientes' },
  { key: 'media', label: 'Mídia', icon: Image, href: '/admin/midia', desc: 'Imagens' },
  { key: 'homepage', label: 'Homepage', icon: Home, href: '/admin/homepage', desc: 'Editor visual' },
  { key: 'promotions', label: 'Promoções', icon: ShoppingCart, href: '/admin/promocoes', desc: 'Ofertas' },
  { key: 'stock', label: 'Estoque', icon: Package, href: '/admin/estoque', desc: 'Controle' },
  { key: 'settings', label: 'Configurações', icon: Settings, href: '/admin/configuracoes', desc: 'Sistema' }
]

export function AdminLayout() {
  const location = useLocation()
  const { ui, toggleSidebar, auth, logout, storeConfig, products } = useAppStore()
  const { theme, setTheme } = useThemeStore()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState(0)
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)

  useEffect(() => {
    const lowStock = storeConfig.lowStockThreshold || 5
    const count = products.filter(p => p.active !== false && p.stock <= lowStock && p.stock > 0).length
    const outOfStock = products.filter(p => p.stock === 0).length
    setNotifications(count + outOfStock)
  }, [storeConfig.lowStockThreshold, products])

  const handleLogout = () => {
    logout()
    localStorage.removeItem('joias-auth-token')
    localStorage.removeItem('joias-auth-user')
  }

  const currentPage = ADMIN_MENU.find(m => location.pathname === m.href || (m.href !== '/admin' && location.pathname.startsWith(m.href)))

  return (
    <div className="flex min-h-screen bg-ivory dark:bg-noir">
      {/* Background gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(212,175,55,0.03),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top_left,rgba(212,175,55,0.05),transparent_60%)]" aria-hidden="true" />
      
      <AnimatePresence mode="wait">
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-noir/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 flex shrink-0 flex-col bg-white/95 dark:bg-noir-2/95 backdrop-blur-xl border-r border-gold/10 transition-all duration-300',
          sidebarCollapsed ? 'w-20' : 'w-72',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo & Brand */}
        <div className="relative flex h-16 items-center justify-between border-b border-gold/10 px-4">
          <div className="absolute inset-0 bg-gradient-to-r from-gold/5 to-transparent" />
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-3 relative z-10"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/30 bg-gradient-to-br from-gold/20 to-gold/40 shadow-lg shadow-gold/10">
                <Shield className="h-5 w-5 text-gold" strokeWidth={1.75} />
              </div>
              <span className="font-display font-semibold text-noir dark:text-ivory">Admin</span>
            </motion.div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="relative z-10 flex h-9 w-9 items-center justify-center rounded-xl text-stone-mid hover:bg-gold/10 hover:text-gold transition-colors lg:hidden"
            aria-label={sidebarCollapsed ? 'Expandir menu' : 'Colapsar menu'}
          >
            {sidebarCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1" role="navigation" aria-label="Menu administrativo">
          {ADMIN_MENU.map((item, index) => {
            const isActive = location.pathname === item.href || (item.href !== '/admin' && location.pathname.startsWith(item.href))
            return (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.03 }}
              >
                <NavLink
                  to={item.href}
                  className={({ isActive: active }) => cn(
                    'relative group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 overflow-hidden',
                    active
                      ? 'bg-gradient-to-r from-gold/10 to-gold/5 text-gold dark:from-gold/20 dark:to-gold/10 shadow-lg shadow-gold/10'
                      : 'text-stone-mid hover:bg-gold/5 hover:text-gold dark:text-stone-soft',
                    sidebarCollapsed && 'justify-center px-2'
                  )}
                  title={sidebarCollapsed ? item.label : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  onMouseEnter={() => setHoveredItem(item.key)}
                  onMouseLeave={() => setHoveredItem(null)}
                >
                  <span className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-lg transition-all duration-200',
                    isActive
                      ? 'bg-gold/20 text-gold scale-100'
                      : 'bg-transparent text-stone-mid group-hover:bg-gold/10 group-hover:text-gold group-hover:scale-105'
                  )}>
                    <item.icon className="h-5 w-5 flex-shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  {!sidebarCollapsed && (
                    <span className="flex-1 text-left whitespace-nowrap truncate">
                      {item.label}
                    </span>
                  )}
                  {!sidebarCollapsed && !isActive && (
                    <span className="absolute right-3 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-stone-mid uppercase tracking-wide">
                      {item.desc}
                    </span>
                  )}
                  {item.key === 'products' && notifications > 0 && !sidebarCollapsed && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red text-[10px] font-semibold text-white"
                    >
                      {notifications > 9 ? '9+' : notifications}
                    </motion.span>
                  )}
                  {/* Active indicator */}
                  {isActive && !sidebarCollapsed && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: 4 }}
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-3/4 w-1 bg-gold rounded-r-full"
                    />
                  )}
                </NavLink>
              </motion.div>
            )
          })}
        </nav>

        {/* Bottom: User & Logout */}
        <div className="border-t border-gold/10 p-3">
          {!sidebarCollapsed ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="space-y-2 mb-3">
                <div className="flex items-center gap-3 p-2 rounded-xl bg-gold/5 border border-gold/10">
                  <div className="h-8 w-8 rounded-full border border-gold/30 bg-gold/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-gold" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-noir dark:text-ivory truncate">{auth.user?.name || 'Administrador'}</p>
                    <p className="text-[11px] text-stone-mid dark:text-stone-soft">{auth.isAdmin ? 'Administrador' : 'Usuário'}</p>
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-mid',
                  'hover:bg-red/10 hover:text-red hover:border-red/20 border border-transparent dark:text-stone-soft transition-all duration-200'
                )}
              >
                <LogOut className="h-5 w-5 flex-shrink-0" strokeWidth={1.75} />
                <span>Sair</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <button
                onClick={handleLogout}
                className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl text-stone-mid hover:bg-red/10 hover:text-red hover:border-red/20 border border-transparent transition-all duration-200"
                title="Sair"
              >
                <LogOut className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </motion.div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative flex-1 min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-gold/10 bg-white/95 dark:bg-noir/95 backdrop-blur-xl px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl text-stone-mid hover:bg-gold/10 hover:text-gold transition-colors"
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <motion.h1
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="font-display text-lg font-semibold text-noir dark:text-ivory hidden sm:block"
            >
              {currentPage?.label || 'Painel'}
            </motion.h1>
            {!sidebarCollapsed && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gold/10 text-gold text-[10px] font-medium uppercase tracking-wide">
                <Sparkles className="h-3 w-3" strokeWidth={2} />
                {currentPage?.desc}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-gold/20 bg-white text-stone-mid hover:bg-gold/10 hover:text-gold hover:border-gold/30 transition-all duration-200 dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
              aria-label={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              <motion.div
                animate={{ rotate: theme === 'dark' ? 180 : 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </motion.div>
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-noir px-1.5 py-0.5 text-[10px] text-ivory opacity-0 group-hover:opacity-100 transition-opacity">
                {theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
              </span>
            </button>

            {/* Search */}
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-mid" strokeWidth={1.75} />
              <input
                type="search"
                placeholder="Buscar produtos, usuários, pedidos..."
                className="h-9 w-64 pl-10 pr-4 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory transition-all duration-200"
              />
            </div>

            {/* Notifications */}
            <button
              className={cn(
                'relative flex h-9 w-9 items-center justify-center rounded-xl border border-gold/20 bg-white text-stone-mid hover:bg-gold/10 hover:text-gold hover:border-gold/30 transition-all duration-200 dark:bg-noir-3 dark:border-gold/30 dark:text-ivory',
                notifications > 0 && 'text-red border-red/20'
              )}
              aria-label={`Notificações${notifications > 0 ? ` (${notifications})` : ''}`}
            >
              <Bell className="h-5 w-5" strokeWidth={1.75} />
              {notifications > 0 && (
                <motion.span
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                  className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red text-[10px] font-semibold text-white"
                >
                  {notifications > 9 ? '9+' : notifications}
                </motion.span>
              )}
            </button>

            {/* User Profile */}
            <div className="flex items-center gap-3 pl-3 border-l border-gold/10">
              <div className="relative h-8 w-8 rounded-full border border-gold/30 bg-gradient-to-br from-gold/20 to-gold/40 flex items-center justify-center overflow-hidden">
                <User className="h-4 w-4 text-gold" strokeWidth={1.75} />
                {auth.isAdmin && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red text-[8px] font-bold text-white">
                    ★
                  </span>
                )}
              </div>
              {!sidebarCollapsed && (
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-medium text-noir dark:text-ivory">{auth.user?.name || 'Admin'}</p>
                  <p className="text-[11px] text-stone-mid dark:text-stone-soft">{auth.isAdmin ? 'Administrador' : 'Usuário'}</p>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <AdminErrorBoundary key={location.pathname}>
              <Outlet />
            </AdminErrorBoundary>
          </motion.div>
        </main>
      </div>
    </div>
  )
}