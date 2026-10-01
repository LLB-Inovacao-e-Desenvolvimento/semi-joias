// @ts-nocheck
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Plus, Minus, Edit, Trash2, Save, X, Package, AlertCircle,
  CheckCircle, Download, Upload, Search, ArrowUpDown
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'

const inputCls = 'w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory'

type StockFilter = 'all' | 'low' | 'out' | 'normal'

interface StockMovementForm {
  productId: string
  type: 'in' | 'out' | 'adjustment'
  quantity: number
  reason: string
  reference: string
}

export function AdminStockPage() {
  const {
    products, stockMovements, lowStockThreshold, addStockMovement, updateProduct
  } = useAppStore()

  const [filter, setFilter] = useState<StockFilter>('all')
  const [search, setSearch] = useState('')
  const [showMovement, setShowMovement] = useState(false)
  const [movementForm, setMovementForm] = useState<StockMovementForm>({
    productId: '', type: 'in', quantity: 1, reason: '', reference: ''
  })
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const productsWithStatus = useMemo(() => {
    return products.map(p => ({
      ...p,
      status: p.stock === 0 ? 'out' : p.stock <= (lowStockThreshold || 5) ? 'low' : 'normal'
    }))
  }, [products, lowStockThreshold])

  const filteredProducts = useMemo(() => {
    let result = productsWithStatus
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(p =>
        p.name.toLowerCase().includes(s) ||
        p.sku.toLowerCase().includes(s)
      )
    }
    if (filter !== 'all') {
      result = result.filter(p => p.status === filter)
    }
    return result
  }, [productsWithStatus, search, filter])

  const stats = useMemo(() => ({
    total: productsWithStatus.length,
    normal: productsWithStatus.filter(p => p.status === 'normal').length,
    low: productsWithStatus.filter(p => p.status === 'low').length,
    out: productsWithStatus.filter(p => p.status === 'out').length,
    value: productsWithStatus.reduce((sum, p) => sum + p.price * p.stock, 0)
  }), [productsWithStatus])

  const handleMovementSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!movementForm.productId || movementForm.quantity <= 0) {
      showToast('error', 'Selecione produto e quantidade')
      return
    }
    const product = products.find(p => p.id === movementForm.productId)
    if (!product) { showToast('error', 'Produto não encontrado'); return }

    let newStock = product.stock
    if (movementForm.type === 'in') newStock += movementForm.quantity
    else if (movementForm.type === 'out') newStock = Math.max(0, newStock - movementForm.quantity)
    else if (movementForm.type === 'adjustment') newStock = movementForm.quantity

    updateProduct(movementForm.productId, { stock: newStock })
    addStockMovement({
      productId: movementForm.productId,
      type: movementForm.type,
      quantity: movementForm.quantity,
      reason: movementForm.reason,
      reference: movementForm.reference
    })

    showToast('success', `Estoque atualizado: ${product.name} = ${newStock}`)
    setShowMovement(false)
    setMovementForm({ productId: '', type: 'in', quantity: 1, reason: '', reference: '' })
  }

  const openMovement = (productId?: string) => {
    setMovementForm({ productId: productId || '', type: 'in', quantity: 1, reason: '', reference: '' })
    setShowMovement(true)
  }

  const exportStock = () => {
    const data = filteredProducts.map(p => ({
      SKU: p.sku,
      Produto: p.name,
      Categoria: p.category,
      Estoque: p.stock,
      Status: p.status === 'out' ? 'Sem Estoque' : p.status === 'low' ? 'Baixo' : 'Normal',
      Preço: p.price,
      'Valor Total': p.price * p.stock
    }))
    const csv = [
      Object.keys(data[0] || {}).join(','),
      ...data.map(row => Object.values(row).map(v => `"${v}"`).join(','))
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `estoque-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast('success', 'Estoque exportado (CSV)')
  }

  return (
    <div className="space-y-6">
      <AnimatePresence>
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
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Gestão de Estoque</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Controle de quantidades e movimentações</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportStock}><Download className="h-4 w-4" strokeWidth={1.75} /> Exportar CSV</Button>
          <Button onClick={() => openMovement()}><Plus className="h-4 w-4" strokeWidth={1.75} /> Movimentar</Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="rounded-xl border border-blue/20 bg-blue/5 p-4">
          <div className="flex items-center gap-2 mb-1"><Package className="h-4 w-4 text-blue" strokeWidth={2} /><span className="text-sm text-stone-mid">Total Produtos</span></div>
          <p className="font-display text-2xl font-semibold text-blue">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-green/20 bg-green/5 p-4">
          <div className="flex items-center gap-2 mb-1"><CheckCircle className="h-4 w-4 text-green" strokeWidth={2} /><span className="text-sm text-stone-mid">Normal</span></div>
          <p className="font-display text-2xl font-semibold text-green">{stats.normal}</p>
        </div>
        <div className="rounded-xl border border-amber/20 bg-amber/5 p-4">
          <div className="flex items-center gap-2 mb-1"><AlertCircle className="h-4 w-4 text-amber" strokeWidth={2} /><span className="text-sm text-stone-mid">Estoque Baixo (≤{lowStockThreshold || 5})</span></div>
          <p className="font-display text-2xl font-semibold text-amber">{stats.low}</p>
        </div>
        <div className="rounded-xl border border-red/20 bg-red/5 p-4">
          <div className="flex items-center gap-2 mb-1"><AlertCircle className="h-4 w-4 text-red" strokeWidth={2} /><span className="text-sm text-stone-mid">Sem Estoque</span></div>
          <p className="font-display text-2xl font-semibold text-red">{stats.out}</p>
        </div>
        <div className="rounded-xl border border-purple/20 bg-purple/5 p-4">
          <div className="flex items-center gap-2 mb-1"><Package className="h-4 w-4 text-purple" strokeWidth={2} /><span className="text-sm text-stone-mid">Valor Total (R$)</span></div>
          <p className="font-display text-2xl font-semibold text-purple">{formatPrice(stats.value)}</p>
        </div>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-mid" strokeWidth={1.75} />
            <input type="search" placeholder="Buscar por nome ou SKU..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" />
          </div>
          <div className="flex gap-2">
            <select value={filter} onChange={e => setFilter(e.target.value as StockFilter)} className="px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory">
              <option value="all">Todos</option>
              <option value="normal">Normal</option>
              <option value="low">Estoque Baixo</option>
              <option value="out">Sem Estoque</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-gold/15 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gold/10 bg-gold/5 dark:bg-gold/10">
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Produto</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">SKU</th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-gold">Estoque</th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-gold">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold">Valor Unit.</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold">Valor Total</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {filteredProducts.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-stone-mid dark:text-stone-soft">Nenhum produto</td></tr>
              ) : (
                filteredProducts.map(p => (
                  <tr key={p.id} className={p.status === 'out' ? 'bg-red/5' : p.status === 'low' ? 'bg-amber/5' : ''}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg overflow-hidden bg-gold/5">
                          {p.thumbnail ? <img src={p.thumbnail} alt={p.name} className="h-full w-full object-cover" /> : <Package className="h-5 w-5 text-gold/40 mx-auto mt-1" strokeWidth={1.5} />}
                        </div>
                        <div><p className="font-medium text-noir dark:text-ivory truncate max-w-[200px]">{p.name}</p><p className="text-[11px] text-stone-mid">{p.category} · {p.subcategory}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft font-mono">{p.sku || '—'}</td>
                    <td className="px-4 py-3 text-center font-medium text-noir dark:text-ivory">{p.stock}</td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={p.status === 'out' ? 'error' : p.status === 'low' ? 'warning' : 'success'} size="xs">
                        {p.status === 'out' ? 'Sem Estoque' : p.status === 'low' ? 'Estoque Baixo' : 'Normal'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right text-noir dark:text-ivory">{formatPrice(p.price)}</td>
                    <td className="px-4 py-3 text-right font-medium text-noir dark:text-ivory">{formatPrice(p.price * p.stock)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => openMovement(p.id)}><Plus className="h-4 w-4" strokeWidth={1.75} /> Ajustar</Button>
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
        transition={{ delay: 0.2 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-4">
          <ArrowUpDown className="h-5 w-5 text-gold" strokeWidth={1.75} />
          Histórico de Movimentações
        </h3>
        <div className="rounded-xl border border-gold/15 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gold/10 bg-gold/5 dark:bg-gold/10">
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Data</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Produto</th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-gold">Tipo</th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-gold">Qtd</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Motivo</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Referência</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {stockMovements.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-stone-mid dark:text-stone-soft">Nenhuma movimentação registrada</td></tr>
              ) : (
                [...stockMovements].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 50).map(m => {
                  const product = products.find(p => p.id === m.productId)
                  return (
                    <tr key={m.id}>
                      <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{new Date(m.createdAt).toLocaleString('pt-BR')}</td>
                      <td className="px-4 py-3 text-sm text-noir dark:text-ivory">{product?.name || m.productId}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant={m.type === 'in' ? 'success' : m.type === 'out' ? 'error' : 'info'} size="xs">
                          {m.type === 'in' ? 'Entrada' : m.type === 'out' ? 'Saída' : 'Ajuste'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center font-medium">{m.type === 'in' ? '+' : m.type === 'out' ? '-' : ''}{m.quantity}</td>
                      <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{m.reason}</td>
                      <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{m.reference || '—'}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.section>

      <AnimatePresence>
        {showMovement && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={() => setShowMovement(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">Movimentar Estoque</h3>
                <button onClick={() => setShowMovement(false)} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <form onSubmit={handleMovementSubmit} className="space-y-4 p-5">
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Produto <span className="text-red">*</span></label>
                  <select value={movementForm.productId} onChange={e => setMovementForm({ ...movementForm, productId: e.target.value })} className={inputCls} required>
                    <option value="">Selecione...</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (Estoque: {p.stock})</option>)}
                  </select>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Tipo</label>
                    <select value={movementForm.type} onChange={e => setMovementForm({ ...movementForm, type: e.target.value as any })} className={inputCls}>
                      <option value="in">Entrada (+)</option>
                      <option value="out">Saída (-)</option>
                      <option value="adjustment">Ajuste (=)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Quantidade</label>
                    <input required type="number" min="1" value={movementForm.quantity} onChange={e => setMovementForm({ ...movementForm, quantity: parseInt(e.target.value) || 1 })} className={inputCls} />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Motivo</label>
                  <input value={movementForm.reason} onChange={e => setMovementForm({ ...movementForm, reason: e.target.value })} className={inputCls} placeholder="Compra de fornecedor, Venda, Ajuste inventário..." />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Referência (opcional)</label>
                  <input value={movementForm.reference} onChange={e => setMovementForm({ ...movementForm, reference: e.target.value })} className={inputCls} placeholder="NF-e 1234, Pedido #567, Inventário anual..." />
                </div>
                <div className="pt-4 border-t border-gold/15 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowMovement(false)}>Cancelar</Button>
                  <Button type="submit"><Save className="h-4 w-4" strokeWidth={1.75} /> Confirmar</Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

