// @ts-nocheck
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Link } from 'react-router-dom'
import {
  Plus, Search, ChevronDown, ChevronUp, Filter,
  Package, Edit, Trash2, Download, Upload,
  AlertCircle, CheckCircle
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'

export function AdminProductsPage() {
  const {
    products, categories, deleteProduct, addProduct,
    lowStockThreshold
  } = useAppStore()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | string>('all')
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'stock' | 'updated' | 'created'>('updated')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const ITEMS_PER_PAGE = 20

  const filteredProducts = useMemo(() => {
    let result = [...products]

    if (search) {
      const s = search.toLowerCase()
      result = result.filter(p =>
        p.name.toLowerCase().includes(s) ||
        p.sku.toLowerCase().includes(s) ||
        p.category.toLowerCase().includes(s) ||
        p.subcategory.toLowerCase().includes(s)
      )
    }

    if (categoryFilter !== 'all') {
      result = result.filter(p => p.category === categoryFilter)
    }

    if (statusFilter !== 'all') {
      switch (statusFilter) {
        case 'active':
          result = result.filter(p => p.active !== false)
          break
        case 'inactive':
          result = result.filter(p => p.active === false)
          break
        case 'featured':
          result = result.filter(p => p.featured)
          break
        case 'low-stock':
          result = result.filter(p => p.stock > 0 && p.stock <= (lowStockThreshold || 5))
          break
        case 'out-of-stock':
          result = result.filter(p => p.stock === 0)
          break
      }
    }

    result.sort((a, b) => {
      let aVal: unknown, bVal: unknown
      switch (sortBy) {
        case 'name': aVal = a.name; bVal = b.name; break
        case 'price': aVal = a.price; bVal = b.price; break
        case 'stock': aVal = a.stock; bVal = b.stock; break
        case 'updated': aVal = a.updatedAt || a.createdAt; bVal = b.updatedAt || b.createdAt; break
        case 'created': aVal = a.createdAt; bVal = b.createdAt; break
      }
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

    return result
  }, [products, search, categoryFilter, statusFilter, sortBy, sortOrder, lowStockThreshold])

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  const paginatedProducts = filteredProducts.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedProducts.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(paginatedProducts.map(p => p.id))
    }
  }

  const handleBulkAction = (action: 'activate' | 'deactivate' | 'delete' | 'feature') => {
    if (!selectedIds.length) return
    if (action === 'delete' && !confirm(`Excluir ${selectedIds.length} produtos?`)) return

    selectedIds.forEach(id => {
      const product = products.find(p => p.id === id)
      if (!product) return

      switch (action) {
        case 'activate':
          useAppStore.getState().updateProduct(id, { active: true })
          break
        case 'deactivate':
          useAppStore.getState().updateProduct(id, { active: false })
          break
        case 'delete':
          deleteProduct(id)
          break
        case 'feature':
          useAppStore.getState().updateProduct(id, { featured: !product.featured })
          break
      }
    })
    setSelectedIds([])
    setMsg({ type: 'success', text: `${selectedIds.length} produtos atualizados` })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleDelete = (id: string) => {
    if (!confirm('Excluir este produto?')) return
    deleteProduct(id)
    setMsg({ type: 'success', text: 'Produto excluído' })
    setTimeout(() => setMsg(null), 3000)
  }

  const exportProducts = () => {
    const data = JSON.stringify(filteredProducts, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `produtos-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg({ type: 'success', text: 'Produtos exportados' })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target?.result as string)
        if (Array.isArray(imported)) {
          imported.forEach((p: any) => addProduct(p))
          setMsg({ type: 'success', text: `${imported.length} produtos importados` })
        } else setMsg({ type: 'error', text: 'Formato inválido' })
      } catch { setMsg({ type: 'error', text: 'Arquivo JSON inválido' }) }
      setTimeout(() => setMsg(null), 3000)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Produtos</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Gerencie o catálogo da loja</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gold/20 px-4 py-2 text-sm text-noir transition hover:bg-gold/10 dark:text-ivory">
            <Upload className="h-4 w-4" strokeWidth={1.75} /> Importar
            <input type="file" accept=".json" hidden onChange={handleImport} />
          </label>
          <Button variant="outline" size="sm" onClick={exportProducts}>
            <Download className="h-4 w-4" strokeWidth={1.75} /> Exportar
          </Button>
          <Link to="/admin/produtos/novo">
            <Button size="sm"><Plus className="h-4 w-4" strokeWidth={1.75} /> Novo Produto</Button>
          </Link>
        </div>
      </motion.div>

      {msg && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className={cn(
            'fixed top-20 right-6 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 shadow-xl',
            msg.type === 'success' ? 'border-green/30 bg-green/10 text-green dark:bg-green/20' : 'border-red/30 bg-red/10 text-red dark:bg-red/20'
          )}
        >
          {msg.type === 'success' ? <CheckCircle className="h-5 w-5" strokeWidth={2} /> : <AlertCircle className="h-5 w-5" strokeWidth={2} />}
          <span className="text-sm font-medium">{msg.text}</span>
        </motion.div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-mid" strokeWidth={1.75} />
            <input
              type="search"
              placeholder="Buscar por nome, SKU, categoria..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="h-4 w-4" strokeWidth={1.75} /> Filtros
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div>
                <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Categoria</label>
                <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory">
                  <option value="all">Todas</option>
                  {categories.filter(c => c.active).map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Status</label>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory">
                  <option value="all">Todos</option>
                  <option value="active">Ativos</option>
                  <option value="inactive">Inativos</option>
                  <option value="featured">Em Destaque</option>
                  <option value="low-stock">Estoque Baixo</option>
                  <option value="out-of-stock">Sem Estoque</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Ordenar por</label>
                <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory">
                  <option value="updated">Atualização</option>
                  <option value="created">Criação</option>
                  <option value="name">Nome</option>
                  <option value="price">Preço</option>
                  <option value="stock">Estoque</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button variant="outline" size="sm" onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}>
                  {sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber/20 bg-amber/5 p-3 text-amber dark:bg-amber/10"
          >
            <span className="text-sm font-medium">{selectedIds.length} selecionados</span>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('activate')}>Ativar</Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('deactivate')}>Desativar</Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('feature')}>Destaque</Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('delete')} className="text-red border-red/20 hover:bg-red/5">Excluir</Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>Limpar</Button>
          </motion.div>
        )}

        <div className="rounded-xl border border-gold/15 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gold/10 bg-gold/5 dark:bg-gold/10">
                <th className="px-4 py-3 w-12 text-center">
                  <input type="checkbox" checked={selectedIds.length === paginatedProducts.length && paginatedProducts.length > 0} onChange={toggleSelectAll} className="rounded border-gold/30" />
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold cursor-pointer hover:text-gold/80" onClick={() => { setSortBy('name'); setSortOrder(sortBy === 'name' && sortOrder === 'asc' ? 'desc' : 'asc') }}>
                  Produto {sortBy === 'name' && (sortOrder === 'asc' ? <ChevronUp className="inline h-3 w-3" /> : <ChevronDown className="inline h-3 w-3" />)}
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Categoria</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold" onClick={() => { setSortBy('price'); setSortOrder(sortBy === 'price' && sortOrder === 'asc' ? 'desc' : 'asc') }}>
                  Preço {sortBy === 'price' && (sortOrder === 'asc' ? <ChevronUp className="inline h-3 w-3" /> : <ChevronDown className="inline h-3 w-3" />)}
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold" onClick={() => { setSortBy('stock'); setSortOrder(sortBy === 'stock' && sortOrder === 'asc' ? 'desc' : 'asc') }}>
                  Estoque {sortBy === 'stock' && (sortOrder === 'asc' ? <ChevronUp className="inline h-3 w-3" /> : <ChevronDown className="inline h-3 w-3" />)}
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {paginatedProducts.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-stone-mid dark:text-stone-soft">Nenhum produto encontrado</td></tr>
              ) : (
                paginatedProducts.map(p => (
                  <tr key={p.id} className={p.active === false ? 'opacity-50' : ''}>
                    <td className="px-4 py-3 text-center">
                      <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleSelect(p.id)} className="rounded border-gold/30" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 rounded-lg overflow-hidden bg-gold/5">
                          {p.thumbnail ? <img src={p.thumbnail} alt={p.name} className="h-full w-full object-cover" /> : <Package className="h-6 w-6 text-gold/40 mx-auto mt-2" strokeWidth={1.5} />}
                        </div>
                        <div className="min-w-0">
                          <Link to={`/admin/produtos/${p.id}/editar`} className="truncate block text-sm font-medium text-noir dark:text-ivory hover:text-gold">{p.name}</Link>
                          <p className="text-[11px] text-stone-mid dark:text-stone-soft">{p.sku || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">
                      {p.category} · {p.subcategory}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-noir dark:text-ivory">
                      {formatPrice(p.price)}
                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                        <span className="ml-2 line-through text-sm text-stone-mid dark:text-stone-soft">{formatPrice(p.compareAtPrice)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={cn('font-medium', p.stock === 0 ? 'text-red' : p.stock <= (lowStockThreshold || 5) ? 'text-amber' : 'text-green')}>
                        {p.stock} un.
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.active === false && <Badge variant="secondary" size="xs">Inativo</Badge>}
                        {p.featured && <Badge variant="gold" size="xs">Destaque</Badge>}
                        {p.new && <Badge variant="success" size="xs">Novo</Badge>}
                        {p.bestSeller && <Badge variant="info" size="xs">Mais Vendido</Badge>}
                        {p.promotion && <Badge variant="promo" size="xs">Promo</Badge>}
                        {p.stock === 0 && <Badge variant="error" size="xs">Sem Estoque</Badge>}
                        {p.stock > 0 && p.stock <= (lowStockThreshold || 5) && <Badge variant="warning" size="xs">Estoque Baixo</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/admin/produtos/${p.id}/editar`} className="flex h-8 w-8 items-center justify-center rounded-xl border border-gold/20 text-stone-mid hover:bg-gold/10 hover:text-gold transition-colors" title="Editar"><Edit className="h-4 w-4" strokeWidth={1.75} /></Link>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(p.id)} aria-label="Excluir" className="text-red hover:bg-red/5"><Trash2 className="h-4 w-4" strokeWidth={1.75} /></Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-stone-mid dark:text-stone-soft">
              Página {page} de {totalPages} · {filteredProducts.length} produtos
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Anterior</Button>
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Próxima</Button>
            </div>
          </div>
        )}
      </motion.section>
    </div>
  )
}

