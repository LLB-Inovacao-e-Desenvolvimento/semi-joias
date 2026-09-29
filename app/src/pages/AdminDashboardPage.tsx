import { useEffect, useMemo } from 'react'
import { motion } from 'motion/react'
import {
  Package, Users, TrendingUp, TrendingDown, DollarSign,
  ShoppingCart, AlertCircle, CheckCircle, Box, Eye, Clock,
  ArrowUpRight, ArrowDownRight, Minus, Plus, User
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppStore } from '@/stores/app'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'

export function AdminDashboardPage() {
  const {
    products, categories, users, finance, promotions, stockMovements,
    storeConfig, auth, getTotalIncome, getTotalExpenses, getProfit,
  } = useAppStore()

  const lowStockThreshold = storeConfig.lowStockThreshold

  const activeProducts = products.filter(p => p.active !== false)
  const featuredProducts = activeProducts.filter(p => p.featured)
  const newProducts = activeProducts.filter(p => p.new)
  const bestSellerProducts = activeProducts.filter(p => p.bestSeller)
  const promotionProducts = activeProducts.filter(p => p.promotion)
  const lowStockProducts = activeProducts.filter(p => p.stock > 0 && p.stock <= (lowStockThreshold || 5))
  const outOfStockProducts = activeProducts.filter(p => p.stock === 0)

  const totalIncome = getTotalIncome()
  const totalExpenses = getTotalExpenses()
  const profit = getProfit()

  const recentFinance = useMemo(() => 
    [...finance].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5),
    [finance]
  )

  const recentProducts = useMemo(() =>
    [...products].sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()).slice(0, 5),
    [products]
  )

  const recentUsers = useMemo(() =>
    [...users].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5),
    [users]
  )

  const stats = [
    {
      key: 'products',
      label: 'Total de Produtos',
      value: activeProducts.length,
      icon: Package,
      color: 'text-blue',
      bg: 'bg-blue/10 border-blue/20',
      iconBg: 'bg-blue/10',
      trend: { value: newProducts.length, label: 'novidades' }
    },
    {
      key: 'categories',
      label: 'Categorias Ativas',
      value: categories.filter(c => c.active).length,
      icon: Box,
      color: 'text-purple',
      bg: 'bg-purple/10 border-purple/20',
      iconBg: 'bg-purple/10',
      trend: { value: categories.filter(c => c.featured).length, label: 'em destaque' }
    },
    {
      key: 'users',
      label: 'Usuários Cadastrados',
      value: users.filter(u => u.active).length,
      icon: Users,
      color: 'text-green',
      bg: 'bg-green/10 border-green/20',
      iconBg: 'bg-green/10',
      trend: { value: users.filter(u => u.role === 'admin').length, label: 'admins' }
    },
    {
      key: 'revenue',
      label: 'Receita Total',
      value: formatPrice(totalIncome),
      icon: DollarSign,
      color: 'text-emerald',
      bg: 'bg-emerald/10 border-emerald/20',
      iconBg: 'bg-emerald/10',
      trend: { value: formatPrice(profit), label: 'lucro líquido', positive: profit >= 0 }
    },
    {
      key: 'lowStock',
      label: 'Estoque Baixo',
      value: lowStockProducts.length,
      icon: AlertCircle,
      color: 'text-amber',
      bg: 'bg-amber/10 border-amber/20',
      iconBg: 'bg-amber/10',
      trend: { value: outOfStockProducts.length, label: 'sem estoque' }
    },
    {
      key: 'promotions',
      label: 'Promoções Ativas',
      value: promotions.filter(p => p.active && new Date(p.endDate) >= new Date()).length,
      icon: ShoppingCart,
      color: 'text-rose',
      bg: 'bg-rose/10 border-rose/20',
      iconBg: 'bg-rose/10',
      trend: { value: promotionProducts.length, label: 'produtos em promo' }
    }
  ]

  const quickActions = [
    { label: 'Novo Produto', href: '/admin/produtos/novo', icon: Plus, color: 'bg-gold/10 text-gold hover:bg-gold/20' },
    { label: 'Nova Categoria', href: '/admin/categorias', icon: Plus, color: 'bg-blue/10 text-blue hover:bg-blue/20' },
    { label: 'Gerenciar Estoque', href: '/admin/estoque', icon: Box, color: 'bg-purple/10 text-purple hover:bg-purple/20' },
    { label: 'Configurar Homepage', href: '/admin/homepage', icon: Eye, color: 'bg-emerald/10 text-emerald hover:bg-emerald/20' },
    { label: 'Nova Promoção', href: '/admin/promocoes', icon: ShoppingCart, color: 'bg-rose/10 text-rose hover:bg-rose/20' },
    { label: 'Ver Configurações', href: '/admin/configuracoes', icon: Clock, color: 'bg-slate/10 text-slate hover:bg-slate/20' }
  ]

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Dashboard</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Visão geral da loja e métricas principais</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action, i) => (
            <motion.div
              key={action.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 + i * 0.05 }}
            >
              <Link to={action.href} className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors',
                action.color
              )}>
                <action.icon className="h-4 w-4" strokeWidth={2} />
                {action.label}
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        {stats.map((stat, i) => (
          <motion.div
            key={stat.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + i * 0.05 }}
            className={cn(
              'rounded-2xl border p-5 transition-all hover:shadow-xl',
              stat.bg,
              'dark:border-transparent'
            )}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-stone-mid dark:text-stone-soft">{stat.label}</p>
                <p className={cn('font-display text-2xl font-semibold mt-1', stat.color)}>{stat.value}</p>
                <div className="flex items-center gap-2 mt-2">
                  <stat.icon className={cn('h-4 w-4', stat.iconBg, stat.color)} strokeWidth={2} />
                  <span className="text-xs text-stone-mid dark:text-stone-soft">{stat.trend.label}: <span className="font-medium">{stat.trend.value}</span></span>
                  {stat.trend.positive !== undefined && (
                    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', stat.trend.positive ? 'text-green' : 'text-red')}>
                      {stat.trend.positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {stat.trend.value}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
        >
          <div className="mb-6 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
              <DollarSign className="h-5 w-5 text-gold" strokeWidth={1.75} />
              Resumo Financeiro
            </h3>
            <Link to="/admin/configuracoes" className="text-sm text-gold hover:underline">Ver tudo</Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className={cn('rounded-xl p-4', profit >= 0 ? 'bg-green/5 border border-green/20' : 'bg-red/5 border border-red/20')}>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className={cn('h-4 w-4', profit >= 0 ? 'text-green' : 'text-red')} strokeWidth={2} />
                <span className="text-sm font-medium text-noir dark:text-ivory">Lucro Líquido</span>
              </div>
              <p className={cn('font-display text-2xl font-semibold', profit >= 0 ? 'text-green' : 'text-red')}>
                {formatPrice(profit)}
              </p>
            </div>
            <div className="rounded-xl border border-green/20 bg-green/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-green" strokeWidth={2} />
                <span className="text-sm font-medium text-noir dark:text-ivory">Receitas</span>
              </div>
              <p className="font-display text-2xl font-semibold text-green">{formatPrice(totalIncome)}</p>
            </div>
            <div className="rounded-xl border border-red/20 bg-red/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown className="h-4 w-4 text-red" strokeWidth={2} />
                <span className="text-sm font-medium text-noir dark:text-ivory">Despesas</span>
              </div>
              <p className="font-display text-2xl font-semibold text-red">{formatPrice(totalExpenses)}</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-gold/15 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gold/10 bg-gold/5 dark:bg-gold/10">
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Data</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Tipo</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Categoria</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Descrição</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {recentFinance.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-stone-mid dark:text-stone-soft">Nenhuma transação registrada</td></tr>
                ) : (
                  recentFinance.map(record => (
                    <tr key={record.id}>
                      <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{new Date(record.date).toLocaleDateString('pt-BR')}</td>
                      <td className="px-4 py-3">
                        <Badge variant={record.type === 'income' ? 'success' : 'error'} size="sm">
                          {record.type === 'income' ? 'Receita' : 'Despesa'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{record.category}</td>
                      <td className="px-4 py-3 text-sm text-noir dark:text-ivory">{record.description}</td>
                      <td className={cn('px-4 py-3 text-right font-medium', record.type === 'income' ? 'text-green' : 'text-red')}>
                        {record.type === 'income' ? '+' : '-'}{formatPrice(record.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
        >
          <div className="mb-6 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
              <Package className="h-5 w-5 text-gold" strokeWidth={1.75} />
              Produtos Recentes
            </h3>
            <Link to="/admin/produtos" className="text-sm text-gold hover:underline">Ver todos</Link>
          </div>

          <div className="space-y-3">
            {recentProducts.length === 0 ? (
              <div className="py-8 text-center">
                <Package className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
                <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhum produto cadastrado</p>
                <Link to="/admin/produtos/novo" className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
                  <Plus className="h-4 w-4" strokeWidth={2} /> Criar primeiro produto
                </Link>
              </div>
            ) : (
              recentProducts.map(p => (
                <Link key={p.id} to={`/admin/produtos/${p.id}/editar`} className="flex items-center gap-3 p-3 rounded-xl border border-gold/10 hover:bg-gold/5 transition-colors">
                  <div className="h-12 w-12 shrink-0 rounded-lg overflow-hidden bg-gold/5">
                    {p.thumbnail ? (
                      <img src={p.thumbnail} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-6 w-6 text-gold/40 mx-auto mt-2" strokeWidth={1.5} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-noir dark:text-ivory">{p.name}</p>
                    <p className="text-[11px] text-stone-mid dark:text-stone-soft">{p.category} · {p.subcategory}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-sm font-semibold text-noir dark:text-ivory">{formatPrice(p.price)}</p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      {p.active === false && <Badge variant="secondary" size="xs">Inativo</Badge>}
                      {p.stock === 0 && <Badge variant="error" size="xs">Sem estoque</Badge>}
                      {p.stock > 0 && p.stock <= (lowStockThreshold || 5) && <Badge variant="warning" size="xs">Estoque baixo</Badge>}
                      {p.featured && <Badge variant="gold" size="xs">Destaque</Badge>}
                      {p.promotion && <Badge variant="promo" size="xs">Promo</Badge>}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </motion.section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
        >
          <div className="mb-6 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
              <Users className="h-5 w-5 text-gold" strokeWidth={1.75} />
              Últimos Usuários
            </h3>
            <Link to="/admin/usuarios" className="text-sm text-gold hover:underline">Ver todos</Link>
          </div>

          <div className="space-y-3">
            {recentUsers.length === 0 ? (
              <div className="py-8 text-center">
                <Users className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
                <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhum usuário cadastrado</p>
              </div>
            ) : (
              recentUsers.map(u => (
                <div key={u.id} className="flex items-center justify-between p-3 rounded-xl border border-gold/10">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full border border-gold/50 bg-gold/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-gold" strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-noir dark:text-ivory">{u.name}</p>
                      <p className="text-[11px] text-stone-mid dark:text-stone-soft">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={u.role === 'admin' ? 'gold' : 'default'} size="xs">{u.role === 'admin' ? 'Admin' : 'Cliente'}</Badge>
                    <Badge variant={u.active ? 'success' : 'secondary'} size="xs">{u.active ? 'Ativo' : 'Inativo'}</Badge>
                    <span className="text-[11px] text-stone-mid dark:text-stone-soft">{new Date(u.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
        >
          <div className="mb-6 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
              <AlertCircle className="h-5 w-5 text-gold" strokeWidth={1.75} />
              Alertas de Estoque
            </h3>
            <Link to="/admin/estoque" className="text-sm text-gold hover:underline">Ver todos</Link>
          </div>

          <div className="space-y-3">
            {outOfStockProducts.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-red mb-2 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" strokeWidth={2} /> Sem Estoque ({outOfStockProducts.length})
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {outOfStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-red/5 border border-red/10">
                      <span className="text-sm text-noir dark:text-ivory truncate max-w-[200px]">{p.name}</span>
                      <Badge variant="error" size="xs">0 un.</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {lowStockProducts.length > 0 && (
              <div className={outOfStockProducts.length > 0 ? 'pt-4 border-t border-gold/10' : ''}>
                <h4 className="text-sm font-medium text-amber mb-2 flex items-center gap-1">
                  <Minus className="h-3 w-3" strokeWidth={2} /> Estoque Baixo ({lowStockProducts.length})
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {lowStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-amber/5 border border-amber/10">
                      <span className="text-sm text-noir dark:text-ivory truncate max-w-[200px]">{p.name}</span>
                      <Badge variant="warning" size="xs">{p.stock} un.</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {outOfStockProducts.length === 0 && lowStockProducts.length === 0 && (
              <div className="py-8 text-center">
                <CheckCircle className="mx-auto mb-3 h-10 w-10 text-green/60" strokeWidth={1.5} />
                <p className="text-sm text-green dark:text-green">Todos os produtos com estoque normal</p>
              </div>
            )}
          </div>
        </motion.section>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.6 }}
        className="rounded-2xl border border-gold/15 bg-gradient-to-br from-gold/10 to-gold/5 p-6 dark:from-gold/20 dark:to-gold/10"
      >
        <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory mb-4 flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-gold" strokeWidth={1.75} />
          Ações Rápidas
        </h3>
        <p className="text-sm text-stone-mid dark:text-stone-soft mb-4">As tarefas mais comuns para gerenciar sua loja:</p>
        <div className="flex flex-wrap gap-3">
          {quickActions.map((action, i) => (
            <motion.div
              key={action.label}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.1 + i * 0.05 }}
            >
              <Link to={action.href} className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
                action.color
              )}>
                <action.icon className="h-4 w-4" strokeWidth={2} />
                {action.label}
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.section>
    </div>
  )
}