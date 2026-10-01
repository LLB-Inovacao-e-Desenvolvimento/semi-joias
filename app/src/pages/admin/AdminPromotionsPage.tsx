// @ts-nocheck
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Plus, Edit, Trash2, Save, X, Tag, Calendar, Clock,
  Minus, CheckCircle, AlertCircle
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'

type PromoType = 'coupon' | 'scheduled' | 'badge'
type DiscountType = 'percent' | 'fixed'

interface PromoFormData {
  id: string
  name: string
  type: PromoType
  code: string
  discountType: DiscountType
  discountValue: number
  minAmount: number
  maxUses: number
  productIds: string[]
  categoryIds: string[]
  startDate: string
  endDate: string
  active: boolean
}

const emptyPromo: PromoFormData = {
  id: '',
  name: '',
  type: 'coupon',
  code: '',
  discountType: 'percent',
  discountValue: 0,
  minAmount: 0,
  maxUses: 0,
  productIds: [],
  categoryIds: [],
  startDate: new Date().toISOString().split('T')[0],
  endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  active: true
}

export function AdminPromotionsPage() {
  const { promotions, products, categories, addPromotion, updatePromotion, deletePromotion } = useAppStore()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<PromoFormData>(emptyPromo)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyPromo)
    setShowCreate(true)
  }

  const openEdit = (promo: typeof promotions[0]) => {
    setEditingId(promo.id)
    setForm({
      id: promo.id,
      name: promo.name,
      type: promo.type,
      code: promo.code || '',
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      minAmount: promo.minAmount || 0,
      maxUses: promo.maxUses || 0,
      productIds: promo.productIds || [],
      categoryIds: promo.categoryIds || [],
      startDate: promo.startDate.split('T')[0],
      endDate: promo.endDate.split('T')[0],
      active: promo.active
    })
    setShowCreate(true)
  }

  const closeModal = () => {
    setShowCreate(false)
    setEditingId(null)
    setForm(emptyPromo)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || form.discountValue <= 0) {
      showToast('error', 'Preencha nome e valor do desconto')
      return
    }
    if (form.type === 'coupon' && !form.code.trim()) {
      showToast('error', 'Código do cupom é obrigatório')
      return
    }

    const now = new Date().toISOString()
    if (editingId) {
      updatePromotion(editingId, {
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString()
      })
      showToast('success', 'Promoção atualizada')
    } else {
      addPromotion({
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString()
      })
      showToast('success', 'Promoção criada')
    }
    closeModal()
  }

  const handleDelete = (id: string) => {
    if (!confirm('Excluir esta promoção?')) return
    deletePromotion(id)
    showToast('success', 'Promoção excluída')
  }

  const now = new Date()
  const activePromotions = promotions.filter(p => p.active && new Date(p.endDate) >= now)
  const expiredPromotions = promotions.filter(p => p.active && new Date(p.endDate) < now)
  const inactivePromotions = promotions.filter(p => !p.active)

  const inputCls = 'w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory'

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
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Promoções</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Cupons, promoções programadas e badges</p>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4" strokeWidth={1.75} /> Nova Promoção</Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-green/20 bg-green/5 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Tag className="h-4 w-4 text-green" strokeWidth={2} />
            <span className="text-sm text-stone-mid">Ativas</span>
          </div>
          <p className="font-display text-2xl font-semibold text-green">{activePromotions.length}</p>
        </div>
        <div className="rounded-xl border border-amber/20 bg-amber/5 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-4 w-4 text-amber" strokeWidth={2} />
            <span className="text-sm text-stone-mid">Expiradas</span>
          </div>
          <p className="font-display text-2xl font-semibold text-amber">{expiredPromotions.length}</p>
        </div>
        <div className="rounded-xl border border-slate/20 bg-slate/5 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Minus className="h-4 w-4 text-slate" strokeWidth={2} />
            <span className="text-sm text-stone-mid">Inativas</span>
          </div>
          <p className="font-display text-2xl font-semibold text-slate">{inactivePromotions.length}</p>
        </div>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="space-y-4">
          {promotions.length === 0 ? (
            <div className="py-8 text-center">
              <Tag className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
              <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhuma promoção cadastrada</p>
            </div>
          ) : (
            promotions.map(promo => (
              <motion.div
                key={promo.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  'flex items-center justify-between p-4 rounded-xl border transition-colors',
                  promo.active ? 'border-gold/15 bg-white/50' : 'border-slate/10 bg-slate/5 opacity-60'
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    'h-10 w-10 rounded-xl flex items-center justify-center',
                    promo.type === 'coupon' ? 'bg-blue/10 text-blue' :
                    promo.type === 'scheduled' ? 'bg-purple/10 text-purple' :
                    'bg-rose/10 text-rose'
                  )}>
                    {promo.type === 'coupon' && <Tag className="h-5 w-5" strokeWidth={2} />}
                    {promo.type === 'scheduled' && <Calendar className="h-5 w-5" strokeWidth={2} />}
                    {promo.type === 'badge' && <Tag className="h-5 w-5" strokeWidth={2} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-noir dark:text-ivory">{promo.name}</p>
                      <Badge variant={promo.active ? 'success' : 'secondary'} size="xs">{promo.active ? 'Ativa' : 'Inativa'}</Badge>
                      <Badge variant={promo.type === 'coupon' ? 'info' : promo.type === 'scheduled' ? 'purple' : 'rose'} size="xs">{promo.type === 'coupon' ? 'Cupom' : promo.type === 'scheduled' ? 'Programada' : 'Badge'}</Badge>
                    </div>
                    <p className="text-sm text-stone-mid dark:text-stone-soft">
                      {promo.discountType === 'percent' ? `${promo.discountValue}%` : formatPrice(promo.discountValue)} de desconto
                      {promo.code && ` · Código: ${promo.code}`}
                      {promo.productIds?.length && ` · ${promo.productIds.length} produto(s)`}
                      {promo.categoryIds?.length && ` · ${promo.categoryIds.length} categoria(s)`}
                    </p>
                    <p className="text-[11px] text-stone-mid dark:text-stone-soft">
                      {new Date(promo.startDate).toLocaleDateString('pt-BR')} a {new Date(promo.endDate).toLocaleDateString('pt-BR')}
                      {promo.maxUses && ` · Máx ${promo.maxUses} usos (${promo.usedCount} usados)`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(promo)}><Edit className="h-4 w-4" strokeWidth={1.75} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(promo.id)} className="text-red"><Trash2 className="h-4 w-4" strokeWidth={1.75} /></Button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.section>

      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={closeModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">{editingId ? 'Editar Promoção' : 'Nova Promoção'}</h3>
                <button onClick={closeModal} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4 p-5">
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Nome <span className="text-red">*</span></label>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Black Friday, Natal, Cupom Boas-Vindas..." />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Tipo</label>
                    <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as PromoType })} className={inputCls}>
                      <option value="coupon">Cupom de Desconto</option>
                      <option value="scheduled">Promoção Programada</option>
                      <option value="badge">Badge Promocional</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Tipo de Desconto</label>
                    <select value={form.discountType} onChange={e => setForm({ ...form, discountType: e.target.value as DiscountType })} className={inputCls}>
                      <option value="percent">Porcentagem (%)</option>
                      <option value="fixed">Valor Fixo (R$)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Valor do Desconto <span className="text-red">*</span></label>
                    <input required type="number" step="0.01" min="0.01" value={form.discountValue || ''} onChange={e => setForm({ ...form, discountValue: parseFloat(e.target.value) || 0 })} className={inputCls} placeholder="10 ou 50.00" />
                  </div>
                </div>

                {form.type === 'coupon' && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Código do Cupom <span className="text-red">*</span></label>
                    <input required value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} className={inputCls} placeholder="BEMVINDO10, BLACK20..." style={{ textTransform: 'uppercase' }} />
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Valor Mínimo do Pedido</label>
                    <input type="number" step="0.01" min="0" value={form.minAmount || ''} onChange={e => setForm({ ...form, minAmount: parseFloat(e.target.value) || 0 })} className={inputCls} placeholder="Opcional" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Máximo de Usos (0 = ilimitado)</label>
                    <input type="number" min="0" value={form.maxUses || ''} onChange={e => setForm({ ...form, maxUses: parseInt(e.target.value) || 0 })} className={inputCls} placeholder="0" />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Início</label>
                    <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Fim</label>
                    <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} className={inputCls} />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Produtos Aplicáveis (deixe vazio para todos)</label>
                  <select multiple value={form.productIds} onChange={e => setForm({ ...form, productIds: Array.from(e.target.selectedOptions).map(o => o.value) })} className={cn(inputCls, 'h-32')} size={5}>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Categorias Aplicáveis (deixe vazio para todas)</label>
                  <select multiple value={form.categoryIds} onChange={e => setForm({ ...form, categoryIds: Array.from(e.target.selectedOptions).map(o => o.value) })} className={cn(inputCls, 'h-24')} size={3}>
                    {categories.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="rounded border-gold/30" />
                    <span className="text-sm text-noir dark:text-ivory">Promoção Ativa</span>
                  </label>
                </div>

                <div className="pt-4 border-t border-gold/15 flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={closeModal}>Cancelar</Button>
                  <Button type="submit"><Save className="h-4 w-4" strokeWidth={1.75} /> {editingId ? 'Salvar Alterações' : 'Criar Promoção'}</Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

