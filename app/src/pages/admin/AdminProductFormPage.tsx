// @ts-nocheck
'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import {
  Plus, X, Save, Upload, Trash2, Image, Eye, Loader2,
  AlertCircle, CheckCircle, Tag, Package, Gem
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'
import { generateSlug } from '@/utils/format'
import { compressImage, validateImage } from '@/lib/image-utils'

const CATEGORIES = ['joias', 'semi-joias', 'perfumes'] as const
const SUBCATEGORIES: Record<string, string[]> = {
  joias: ['aneis', 'aliancas', 'brincos', 'colares', 'pulseiras', 'pingentes'],
  'semi-joias': ['aneis', 'brincos', 'colares', 'pulseiras', 'pingentes', 'conjuntos'],
  perfumes: ['femininos', 'masculinos', 'unissex', 'importados', 'nacionais', 'kits']
}

const BADGES: Badge[] = ['NOVO', 'MAIS VENDIDO', 'EXCLUSIVO', 'OFERTA', 'ULTIMAS UNIDADES']

interface ProductFormData {
  name: string
  slug: string
  category: string
  subcategory: string
  brand: string
  description: string
  shortDescription: string
  richDescription: string
  benefits: string[]
  price: number
  compareAtPrice: number
  discount: number
  stock: number
  sku: string
  color: string
  size: string
  weight: string
  tags: string[]
  badge: Badge | undefined
  featured: boolean
  new: boolean
  bestSeller: boolean
  promotion: boolean
  images: string[]
  thumbnail: string
  active: boolean
  details: Record<string, unknown>
  seo: {
    metaTitle: string
    metaDescription: string
    ogImage: string
  }
}

const emptyForm: ProductFormData = {
  name: '',
  slug: '',
  category: 'joias',
  subcategory: 'aneis',
  brand: '',
  description: '',
  shortDescription: '',
  richDescription: '',
  benefits: [],
  price: 0,
  compareAtPrice: 0,
  discount: 0,
  stock: 1,
  sku: '',
  color: '',
  size: '',
  weight: '',
  tags: [],
  badge: undefined,
  featured: false,
  new: true,
  bestSeller: false,
  promotion: false,
  images: [''],
  thumbnail: '',
  active: true,
  details: {},
  seo: { metaTitle: '', metaDescription: '', ogImage: '' }
}

export function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const editingId = id || null
  const isEditing = !!editingId

  const {
    products, categories, addProduct, updateProduct,
    lowStockThreshold
  } = useAppStore()

  const [form, setForm] = useState<ProductFormData>(emptyForm)
  const [activeTab, setActiveTab] = useState(0)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [imagePreviews, setImagePreviews] = useState<string[]>([''])
  const [uploading, setUploading] = useState(false)

  const currentProduct = useMemo(() => editingId ? products.find(p => p.id === editingId) : null, [products, editingId])
  const currentCategory = useMemo(() => categories.find(c => c.id === form.category), [categories, form.category])
  const subcategories = currentCategory?.subcategories.filter(s => s.active).map(s => s.id) || SUBCATEGORIES[form.category] || []

  useEffect(() => {
    if (isEditing && currentProduct) {
      const p = currentProduct
      setForm({
        name: p.name,
        slug: p.slug,
        category: p.category,
        subcategory: p.subcategory,
        brand: p.brand || '',
        description: p.description || '',
        shortDescription: p.shortDescription || '',
        richDescription: p.richDescription || '',
        benefits: p.benefits || [],
        price: p.price,
        compareAtPrice: p.compareAtPrice || 0,
        discount: p.discount || 0,
        stock: p.stock || 1,
        sku: p.sku || '',
        color: p.color || '',
        size: p.size || '',
        weight: p.weight || '',
        tags: p.tags || [],
        badge: p.badge,
        featured: p.featured || false,
        new: p.new || false,
        bestSeller: p.bestSeller || false,
        promotion: p.promotion || false,
        images: p.images?.length ? [...p.images] : [''],
        thumbnail: p.thumbnail || '',
        active: p.active !== false,
        details: p.details || {},
        seo: { metaTitle: '', metaDescription: '', ogImage: '' }
      })
      setImagePreviews(p.images?.length ? [...p.images] : [''])
    }
  }, [isEditing, currentProduct])

  useEffect(() => {
    if (form.images.length > 0) {
      setForm(prev => ({ ...prev, thumbnail: form.images[0] }))
    }
  }, [form.images])

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validation = validateImage(file)
    if (!validation.valid) {
      showToast('error', validation.error || 'Arquivo inválido')
      return
    }

    setUploading(true)
    try {
      const compressed = await compressImage(file, { maxWidth: 1920, maxHeight: 1920, quality: 0.8 })
      const dataUrl = compressed.dataUrl
      const newPreviews = [...imagePreviews]
      newPreviews[index] = dataUrl
      setImagePreviews(newPreviews)
      const newImages = [...form.images]
      newImages[index] = dataUrl
      setForm(prev => ({ ...prev, images: newImages }))
    } catch {
      showToast('error', 'Erro ao processar imagem')
    } finally {
      setUploading(false)
    }
  }

  const addImageSlot = () => {
    setImagePreviews(prev => [...prev, ''])
    setForm(prev => ({ ...prev, images: [...prev.images, ''] }))
  }

  const removeImage = (index: number) => {
    if (imagePreviews.length <= 1) return
    setImagePreviews(prev => prev.filter((_, i) => i !== index))
    setForm(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }))
  }

  const reorderImages = (fromIndex: number, toIndex: number) => {
    const newPreviews = [...imagePreviews]
    const [removed] = newPreviews.splice(fromIndex, 1)
    newPreviews.splice(toIndex, 0, removed)
    setImagePreviews(newPreviews)
    setForm(prev => {
      const newImages = [...prev.images]
      const [img] = newImages.splice(fromIndex, 1)
      newImages.splice(toIndex, 0, img)
      return { ...prev, images: newImages }
    })
  }

  const updateField = <K extends keyof ProductFormData>(field: K, value: ProductFormData[K]) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || form.price <= 0) {
      showToast('error', 'Preencha nome e preço do produto')
      return
    }
    if (form.images.filter(Boolean).length === 0) {
      showToast('error', 'Adicione pelo menos uma imagem')
      return
    }

    setLoading(true)

    const now = new Date().toISOString()
    const payload: Omit<ProductFormData, 'id' | 'createdAt' | 'updatedAt'> = {
      ...form,
      slug: form.slug || generateSlug(form.name),
      images: form.images.filter(Boolean),
      thumbnail: form.thumbnail || form.images.find(Boolean) || '',
      discount: form.compareAtPrice > form.price ? Math.round(((form.compareAtPrice - form.price) / form.compareAtPrice) * 100) : 0,
      promotion: form.compareAtPrice > form.price,
      benefits: form.benefits.filter(b => b.trim()),
      tags: form.tags.filter(t => t.trim()),
      updatedAt: now
    }

try {
      if (isEditing) {
        await updateProduct(editingId, payload)
        showToast('success', 'Produto atualizado com sucesso')
      } else {
        await addProduct(payload)
        showToast('success', 'Produto criado com sucesso')
      }
      setTimeout(() => navigate('/admin/produtos'), 1000)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { key: 'basic', label: 'Básico', icon: Package },
    { key: 'pricing', label: 'Preços', icon: Tag },
    { key: 'inventory', label: 'Estoque', icon: Package },
    { key: 'images', label: 'Imagens', icon: Image },
    { key: 'details', label: 'Detalhes', icon: Gem },
    { key: 'seo', label: 'SEO', icon: Eye }
  ]

  const categoryDetails = {
    joias: [
      { key: 'material', label: 'Material', placeholder: 'Ouro 18K, Prata 925...' },
      { key: 'goldKarat', label: 'Quilates', placeholder: '18K, 14K...' },
      { key: 'stones', label: 'Pedras', placeholder: 'Diamante, Zircônia...', isArray: true },
      { key: 'weight', label: 'Peso', placeholder: '3,2 g' },
      { key: 'dimensions', label: 'Dimensões', placeholder: 'Aro 14–18' },
      { key: 'certification', label: 'Certificação', placeholder: 'Garantia da loja' },
      { key: 'warranty', label: 'Garantia', placeholder: 'Vitalícia' },
      { key: 'care', label: 'Cuidados', placeholder: 'Evitar produtos químicos' }
    ],
    'semi-joias': [
      { key: 'material', label: 'Material Base', placeholder: 'Liga metálica' },
      { key: 'plating', label: 'Banho', placeholder: 'Dourado 18K, Ródio...' },
      { key: 'stones', label: 'Pedras', placeholder: 'Zircônia, Cristal...', isArray: true },
      { key: 'color', label: 'Cor', placeholder: 'Dourado, Prateado, Rose' },
      { key: 'warranty', label: 'Garantia', placeholder: '6 meses' },
      { key: 'care', label: 'Cuidados', placeholder: 'Evitar banho, perfume...' }
    ],
    perfumes: [
      { key: 'brand', label: 'Marca', placeholder: 'Nome da marca' },
      { key: 'volume', label: 'Volume', placeholder: '100 ml, 75 ml...' },
      { key: 'type', label: 'Tipo', placeholder: 'Eau de Parfum, Eau de Toilette' },
      { key: 'olfactoryFamily', label: 'Família Olfativa', placeholder: 'Floral, Amadeirado, Cítrico...' },
      { key: 'topNotes', label: 'Notas de Saída', placeholder: 'Jasmim, Bergamota...', isArray: true },
      { key: 'heartNotes', label: 'Notas de Coração', placeholder: 'Rosa, Cedro...', isArray: true },
      { key: 'baseNotes', label: 'Notas de Fundo', placeholder: 'Baunilha, Âmbar...', isArray: true },
      { key: 'concentration', label: 'Concentração', placeholder: '15%, 10%...' },
      { key: 'gender', label: 'Gênero', placeholder: 'Feminino, Masculino, Unissex' }
    ]
  }

  const inputCls = 'w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory'

  return (
    <div className="min-h-screen bg-ivory dark:bg-noir">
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

      <div className="container-lux py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center justify-between"
        >
          <div>
            <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">{isEditing ? 'Editar Produto' : 'Novo Produto'}</h1>
            <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Preencha as informações do produto</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/admin/produtos')}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={loading} loading={loading}><Save className="h-4 w-4" strokeWidth={1.75} /> {isEditing ? 'Salvar Alterações' : 'Criar Produto'}</Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-gold/15 bg-white/50 dark:border-gold/20 dark:bg-noir-2/50"
        >
          <div className="border-b border-gold/15 overflow-x-auto">
            <nav className="flex gap-1 px-4" role="tablist" aria-label="Abas do formulário">
              {tabs.map((tab, i) => (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={activeTab === i}
                  aria-controls={`panel-${tab.key}`}
                  id={`tab-${tab.key}`}
                  onClick={() => setActiveTab(i)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-t-xl transition-colors -mb-px border-b-2',
                    activeTab === i
                      ? 'border-gold text-gold bg-gold/5'
                      : 'border-transparent text-stone-mid hover:text-gold hover:bg-gold/5 dark:text-stone-soft'
                  )}
                >
                  <tab.icon className="h-4 w-4" strokeWidth={2} />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                id={`panel-${tabs[activeTab].key}`}
                role="tabpanel"
                aria-labelledby={`tab-${tabs[activeTab].key}`}
              >
                {/* ABA BÁSICO */}
                {activeTab === 0 && (
                  <div className="space-y-6">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Nome do Produto <span className="text-red">*</span></label>
                      <input required value={form.name} onChange={e => updateField('name', e.target.value)} className={inputCls} placeholder="Anel Solitário em Ouro 18k" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Slug (URL)</label>
                      <input value={form.slug} onChange={e => updateField('slug', e.target.value)} className={inputCls} placeholder="gerado automaticamente" />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Categoria</label>
                        <select value={form.category} onChange={e => { updateField('category', e.target.value); updateField('subcategory', subcategories[0] || '') }} className={inputCls}>
                          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Subcategoria</label>
                        <select value={form.subcategory} onChange={e => updateField('subcategory', e.target.value)} className={inputCls}>
                          {subcategories.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Marca</label>
                      <input value={form.brand} onChange={e => updateField('brand', e.target.value)} className={inputCls} placeholder="Opcional" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Descrição Curta (card/listagem)</label>
                      <textarea rows={2} value={form.shortDescription} onChange={e => updateField('shortDescription', e.target.value)} className={cn(inputCls, 'resize-none')} placeholder="Resumo de até 120 caracteres" maxLength={160} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Descrição Completa</label>
                      <textarea rows={6} value={form.description} onChange={e => updateField('description', e.target.value)} className={cn(inputCls, 'resize-none')} placeholder="Descrição detalhada do produto..." />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Descrição Rica (HTML/Markdown)</label>
                      <textarea rows={4} value={form.richDescription} onChange={e => updateField('richDescription', e.target.value)} className={cn(inputCls, 'resize-none font-mono text-sm')} placeholder="Descrição formatada para a página do produto" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Benefícios (um por linha)</label>
                      <textarea rows={4} value={form.benefits.join('\n')} onChange={e => updateField('benefits', e.target.value.split('\n').map(b => b.trim()))} className={cn(inputCls, 'resize-none font-mono text-sm')} placeholder="Benefício 1\nBenefício 2\nBenefício 3" />
                    </div>
                  </div>
                )}

                {/* ABA PREÇOS */}
                {activeTab === 1 && (
                  <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Preço (R$) <span className="text-red">*</span></label>
                        <input required type="number" step="0.01" min="0.01" value={form.price || ''} onChange={e => updateField('price', parseFloat(e.target.value) || 0)} className={inputCls} placeholder="0,00" />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Preço Antigo (Promoção)</label>
                        <input type="number" step="0.01" min="0" value={form.compareAtPrice || ''} onChange={e => updateField('compareAtPrice', parseFloat(e.target.value) || 0)} className={inputCls} placeholder="Opcional" />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Desconto (%)</label>
                        <input type="number" step="1" min="0" max="100" value={form.discount || ''} onChange={e => updateField('discount', parseInt(e.target.value) || 0)} className={inputCls} placeholder="Auto" readOnly />
                      </div>
                    </div>
                    <div className="rounded-xl border border-gold/15 bg-gold/5 p-4">
                      <p className="text-sm text-stone-mid dark:text-stone-soft mb-2">Preview do Preço:</p>
                      <div className="flex items-center gap-3">
                        <span className="font-display text-2xl font-semibold text-noir dark:text-ivory">{formatPrice(form.price)}</span>
                        {form.compareAtPrice > form.price && (
                          <>
                            <span className="line-through text-lg text-stone-mid dark:text-stone-soft">{formatPrice(form.compareAtPrice)}</span>
                            <Badge variant="promo" size="lg">-{form.discount}%</Badge>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA ESTOQUE */}
                {activeTab === 2 && (
                  <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Quantidade em Estoque <span className="text-red">*</span></label>
                        <input required type="number" min="0" value={form.stock} onChange={e => updateField('stock', parseInt(e.target.value) || 0)} className={inputCls} />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Alerta de Estoque Baixo</label>
                        <input type="number" min="1" value={lowStockThreshold || 5} onChange={e => useAppStore.getState().updateStoreConfig({ lowStockThreshold: parseInt(e.target.value) || 5 })} className={inputCls} placeholder={`Padrão: ${lowStockThreshold || 5}`} />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">SKU / Código</label>
                        <input value={form.sku} onChange={e => updateField('sku', e.target.value)} className={inputCls} placeholder="JOI-AN-001" />
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Cor</label>
                        <input value={form.color} onChange={e => updateField('color', e.target.value)} className={inputCls} placeholder="Dourado, Prateado..." />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Tamanho</label>
                        <input value={form.size} onChange={e => updateField('size', e.target.value)} className={inputCls} placeholder="Único, 14–18, 100ml..." />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Peso</label>
                        <input value={form.weight} onChange={e => updateField('weight', e.target.value)} className={inputCls} placeholder="3,2 g" />
                      </div>
                    </div>
                    <div className="rounded-xl border border-gold/15 bg-gold/5 p-4">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="h-5 w-5 text-amber" strokeWidth={2} />
                        <p className="text-sm text-stone-mid dark:text-stone-soft">
                          Produtos com estoque ≤ <strong>{lowStockThreshold || 5}</strong> aparecerão como "Estoque Baixo" no painel.
                          Estoque 0 = "Sem Estoque" (não comprável).
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA IMAGENS */}
                {activeTab === 3 && (
                  <div className="space-y-6">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-noir dark:text-ivory">Galeria do Produto (primeira = principal)</label>
                      <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {imagePreviews.map((preview, i) => (
                            <div key={i} className="relative group">
                              <div className="aspect-square rounded-xl overflow-hidden border border-gold/20 bg-gold/5">
                                {preview ? (
                                  <img src={preview} alt={`Imagem ${i + 1}`} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full items-center justify-center">
                                    <Image className="h-8 w-8 text-gold/40" strokeWidth={1.5} />
                                  </div>
                                )}
                                {i === 0 && <span className="absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-medium rounded bg-gold/90 text-noir">Principal</span>}
                              </div>
                              <div className="absolute inset-0 flex items-center justify-center bg-noir/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl">
                                <div className="flex gap-2">
                                  <label className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-gold hover:bg-gold/10" title="Substituir">
                                    <Upload className="h-4 w-4" strokeWidth={1.75} />
                                    <input type="file" accept="image/*" hidden onChange={e => handleImageUpload(e, i)} disabled={uploading} />
                                  </label>
                                  {imagePreviews.length > 1 && (
                                    <button type="button" onClick={() => removeImage(i)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-red/10 text-red hover:bg-red/20" title="Remover" disabled={uploading}>
                                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                                    </button>
                                  )}
                                </div>
                              </div>
                              {uploading && <div className="absolute inset-0 flex items-center justify-center bg-noir/60"><Loader2 className="h-6 w-6 animate-spin text-gold" strokeWidth={2} /></div>}
                            </div>
                          ))}
                        </div>
                        <Button type="button" variant="outline" onClick={addImageSlot} disabled={uploading} className="w-full sm:w-auto">
                          <Plus className="h-4 w-4" strokeWidth={1.75} /> Adicionar Imagem
                        </Button>
                      </div>
                    </div>
                    <div className="rounded-xl border border-gold/15 bg-gold/5 p-4">
                      <p className="text-sm text-stone-mid dark:text-stone-soft">
                        <strong>Dicas:</strong> A primeira imagem será a thumbnail (card, listagem). Use fotos quadradas (1:1) para melhor exibição.
                        Imagens são comprimidas automaticamente para WebP (máx 1920px).
                      </p>
                    </div>
                  </div>
                )}

                {/* ABA DETALHES */}
                {activeTab === 4 && (
                  <div className="space-y-6">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Tags (separadas por vírgula)</label>
                      <input value={form.tags.join(', ')} onChange={e => updateField('tags', e.target.value.split(',').map(t => t.trim()).filter(Boolean))} className={inputCls} placeholder="anel, ouro, solitário, presente" />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Badge</label>
                        <select value={form.badge || ''} onChange={e => updateField('badge', e.target.value || undefined)} className={inputCls}>
                          <option value="">Nenhum</option>
                          {BADGES.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={form.featured} onChange={e => updateField('featured', e.target.checked)} className="rounded border-gold/30" />
                          <span className="text-sm text-noir dark:text-ivory">Produto em Destaque</span>
                        </label>
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={form.new} onChange={e => updateField('new', e.target.checked)} className="rounded border-gold/30" />
                          <span className="text-sm text-noir dark:text-ivory">Novidade</span>
                        </label>
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={form.bestSeller} onChange={e => updateField('bestSeller', e.target.checked)} className="rounded border-gold/30" />
                          <span className="text-sm text-noir dark:text-ivory">Mais Vendido</span>
                        </label>
                      </div>
                    </div>

                    <div className="rounded-xl border border-gold/15 bg-gold/5 p-4">
                      <h4 className="font-medium text-noir dark:text-ivory mb-3">Detalhes Específicos por Categoria: {form.category}</h4>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {categoryDetails[form.category as keyof typeof categoryDetails]?.map(field => (
                          <div key={field.key}>
                            <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">{field.label}</label>
                            {field.isArray ? (
                              <textarea rows={2} value={(form.details[field.key] as string[])?.join(', ') || ''} onChange={e => updateField('details', { ...form.details, [field.key]: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })} className={cn(inputCls, 'resize-none text-sm')} placeholder={field.placeholder} />
                            ) : (
                              <input value={(form.details[field.key] as string) || ''} onChange={e => updateField('details', { ...form.details, [field.key]: e.target.value })} className={inputCls} placeholder={field.placeholder} />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-gold/15 bg-gold/5 p-4">
                      <div className="flex items-start gap-3">
                        <Tag className="h-5 w-5 text-gold mt-0.5" strokeWidth={1.75} />
                        <p className="text-sm text-stone-mid dark:text-stone-soft">
                          Campos específicos variam por categoria. Para <strong>joias</strong>: material, quilates, pedras, peso, certificado.
                          Para <strong>semi-joias</strong>: banho, pedras, cor, garantia. Para <strong>perfumes</strong>: marca, volume, família olfativa, notas, concentração.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA SEO */}
                {activeTab === 5 && (
                  <div className="space-y-6">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Meta Title</label>
                      <input value={form.seo.metaTitle} onChange={e => updateField('seo', { ...form.seo, metaTitle: e.target.value })} className={inputCls} placeholder="Título para buscadores (máx 60 chars)" maxLength={60} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Meta Description</label>
                      <textarea rows={3} value={form.seo.metaDescription} onChange={e => updateField('seo', { ...form.seo, metaDescription: e.target.value })} className={cn(inputCls, 'resize-none')} placeholder="Descrição para buscadores (máx 160 chars)" maxLength={160} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">OG Image (compartilhamento social)</label>
                      <input value={form.seo.ogImage} onChange={e => updateField('seo', { ...form.seo, ogImage: e.target.value })} className={inputCls} placeholder="URL da imagem para Facebook/WhatsApp" />
                    </div>
                  </div>
                )}

                {/* STATUS */}
                <div className="pt-4 border-t border-gold/15 flex items-center gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.active} onChange={e => updateField('active', e.target.checked)} className="rounded border-gold/30" />
                    <span className="text-sm text-noir dark:text-ivory">Produto Ativo (visível na loja)</span>
                  </label>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="pt-6 border-t border-gold/15 flex flex-wrap justify-end gap-3">
              <Button variant="outline" onClick={() => navigate('/admin/produtos')}>Cancelar</Button>
              <Button type="submit" disabled={loading} loading={loading}><Save className="h-4 w-4" strokeWidth={1.75} /> {isEditing ? 'Salvar Alterações' : 'Criar Produto'}</Button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
}

