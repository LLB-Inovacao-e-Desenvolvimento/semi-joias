// @ts-nocheck
import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Plus, Edit, Trash2, Save, X,
  GripVertical, Image, Eye, Tag
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { compressImage, validateImage } from '@/lib/image-utils'

interface CategoryFormData {
  id: string
  name: string
  description: string
  image: string
  featured: boolean
  active: boolean
  subcategories: Array<{ id: string; name: string; active: boolean; order: number }>
}

const emptyCategory: CategoryFormData = {
  id: '',
  name: '',
  description: '',
  image: '',
  featured: true,
  active: true,
  subcategories: []
}

const emptySubcategory = { id: '', name: '', active: true, order: 0 }

export function AdminCategoriesPage() {
  const {
    categories, addCategory, updateCategory, deleteCategory, reorderCategories,
    addSubcategory, updateSubcategory, deleteSubcategory
  } = useAppStore()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<CategoryFormData>(emptyCategory)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [uploading, setUploading] = useState(false)

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...emptyCategory, subcategories: [] })
    setShowCreate(true)
  }

  const openEdit = (cat: typeof categories[0]) => {
    setEditingId(cat.id)
    setForm({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      image: cat.image,
      featured: cat.featured,
      active: cat.active,
      subcategories: cat.subcategories.map((s, i) => ({ ...s, order: i }))
    })
    setShowCreate(true)
  }

  const closeModal = () => {
    setShowCreate(false)
    setEditingId(null)
    setForm(emptyCategory)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validation = validateImage(file)
    if (!validation.valid) {
      showToast('error', validation.error || 'Arquivo inválido')
      return
    }

    setUploading(true)
    try {
      const compressed = await compressImage(file, { maxWidth: 800, maxHeight: 600, quality: 0.8 })
      setForm(prev => ({ ...prev, image: compressed.dataUrl }))
    } catch {
      showToast('error', 'Erro ao processar imagem')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      showToast('error', 'Nome da categoria é obrigatório')
      return
    }

    if (editingId) {
      updateCategory(form.id as any, {
        name: form.name,
        description: form.description,
        image: form.image,
        featured: form.featured,
        active: form.active,
        subcategories: form.subcategories
      })
      showToast('success', 'Categoria atualizada')
    } else {
      addCategory({
        id: form.id as any,
        name: form.name,
        description: form.description,
        image: form.image,
        featured: form.featured,
        active: form.active,
        order: categories.length,
        subcategories: form.subcategories.map((s, i) => ({ ...s, category: form.id, order: i }))
      })
      showToast('success', 'Categoria criada')
    }
    closeModal()
  }

  const handleDelete = (id: string) => {
    if (!confirm('Excluir esta categoria? Subcategorias também serão removidas.')) return
    try {
      deleteCategory(id as any)
      showToast('success', 'Categoria excluída')
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao excluir')
    }
  }

  const addSubcategoryRow = () => {
    setForm(prev => ({
      ...prev,
      subcategories: [...prev.subcategories, { ...emptySubcategory, id: `sub_${Date.now()}`, order: prev.subcategories.length }]
    }))
  }

  const removeSubcategory = (index: number) => {
    setForm(prev => ({
      ...prev,
      subcategories: prev.subcategories.filter((_, i) => i !== index)
    }))
  }

  const reorderSubcategories = (fromIndex: number, toIndex: number) => {
    setForm(prev => {
      const newSubs = [...prev.subcategories]
      const [removed] = newSubs.splice(fromIndex, 1)
      newSubs.splice(toIndex, 0, removed)
      return { ...prev, subcategories: newSubs.map((s, i) => ({ ...s, order: i })) }
    })
  }

  const handleReorderCategories = (newOrder: string[]) => {
    reorderCategories(newOrder as any)
    showToast('success', 'Ordem atualizada')
  }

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
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Categorias</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Gerencie categorias e subcategorias</p>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4" strokeWidth={1.75} /> Nova Categoria</Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="mb-6 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">Categorias Principais</h3>
          <span className="text-sm text-stone-mid dark:text-stone-soft">Arraste para reordenar</span>
        </div>

        <div className="space-y-3">
          {categories.length === 0 ? (
            <div className="py-8 text-center">
              <Tag className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
              <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhuma categoria cadastrada</p>
            </div>
          ) : (
            categories.map((cat, index) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center gap-4 p-4 rounded-xl border border-gold/10 hover:bg-gold/5 transition-colors"
              >
                <GripVertical className="h-6 w-6 text-stone-mid cursor-grab active:cursor-grabbing" strokeWidth={1.5} />
                {cat.image && (
                  <img src={cat.image} alt={cat.name} className="h-12 w-12 rounded-lg object-cover" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-noir dark:text-ivory truncate">{cat.name}</p>
                    {cat.featured && <Badge variant="gold" size="xs">Destaque</Badge>}
                    {cat.active ? <Badge variant="success" size="xs">Ativa</Badge> : <Badge variant="secondary" size="xs">Inativa</Badge>}
                  </div>
                  <p className="text-sm text-stone-mid dark:text-stone-soft truncate">{cat.description || 'Sem descrição'}</p>
                  <p className="text-[11px] text-stone-mid dark:text-stone-soft">{cat.subcategories.length} subcategoria(s)</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(cat)}><Edit className="h-4 w-4" strokeWidth={1.75} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(cat.id)} className="text-red"><Trash2 className="h-4 w-4" strokeWidth={1.75} /></Button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>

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
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">{editingId ? 'Editar Categoria' : 'Nova Categoria'}</h3>
                <button onClick={closeModal} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4 p-5">
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Nome <span className="text-red">*</span></label>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Joias, Semi Joias, Perfumes..." />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Descrição</label>
                  <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className={cn(inputCls, 'resize-none')} placeholder="Descrição da categoria..." />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-noir dark:text-ivory">Imagem da Categoria</label>
                  <div className="flex items-center gap-3">
                    {form.image && <img src={form.image} alt="Preview" className="h-16 w-16 rounded-lg object-cover" />}
                    <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gold/20 text-gold hover:bg-gold/10">
                      <Image className="h-6 w-6" strokeWidth={1.75} />
                      <input type="file" accept="image/*" hidden onChange={handleImageUpload} disabled={uploading} />
                    </label>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} className="rounded border-gold/30" />
                    <span className="text-sm text-noir dark:text-ivory">Categoria em Destaque (homepage)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="rounded border-gold/30" />
                    <span className="text-sm text-noir dark:text-ivory">Ativa</span>
                  </label>
                </div>

                <div className="border-t border-gold/15 pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-noir dark:text-ivory">Subcategorias</h4>
                    <Button type="button" variant="outline" size="sm" onClick={addSubcategoryRow}><Plus className="h-4 w-4" strokeWidth={1.75} /> Adicionar</Button>
                  </div>
                  <div className="space-y-2">
                    {form.subcategories.map((sub, i) => (
                      <div key={sub.id} className="flex items-center gap-2">
                        <GripVertical className="h-5 w-5 text-stone-mid cursor-grab" strokeWidth={1.5} />
                        <input value={sub.name} onChange={e => setForm({ ...form, subcategories: form.subcategories.map((s, j) => j === i ? { ...s, name: e.target.value } : s) })} className={cn(inputCls, 'flex-1')} placeholder="Nome da subcategoria" />
                        <label className="flex items-center gap-1 cursor-pointer shrink-0">
                          <input type="checkbox" checked={sub.active} onChange={e => setForm({ ...form, subcategories: form.subcategories.map((s, j) => j === i ? { ...s, active: e.target.checked } : s) })} className="rounded border-gold/30" />
                          <span className="text-[11px] text-stone-mid">Ativa</span>
                        </label>
                        <button type="button" onClick={() => removeSubcategory(i)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-red/10 text-red hover:bg-red/20"><Trash2 className="h-4 w-4" strokeWidth={1.75} /></button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={closeModal}>Cancelar</Button>
                  <Button type="submit" className="flex-1"><Save className="h-4 w-4" strokeWidth={1.75} /> {editingId ? 'Salvar Alterações' : 'Criar Categoria'}</Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Need to import CheckCircle and AlertCircle
import { CheckCircle, AlertCircle } from 'lucide-react'

