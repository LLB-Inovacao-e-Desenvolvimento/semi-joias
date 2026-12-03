// @ts-nocheck
import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Plus, Edit, Trash2, Save, X, Image, Eye, GripVertical,
  LayoutGrid, LayoutList, Columns, Type, Star, MessageSquare,
  Mail, Bell, Building2, Heart, Shield,
  Package, CheckCircle, AlertCircle
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'
import { compressImage, validateImage } from '@/lib/image-utils'

const SECTION_TYPES = [
  { value: 'hero', label: 'Hero', icon: LayoutGrid },
  { value: 'banners', label: 'Banners', icon: Image },
  { value: 'categories', label: 'Categorias', icon: Columns },
  { value: 'products', label: 'Produtos', icon: Package },
  { value: 'testimonials', label: 'Depoimentos', icon: MessageSquare },
  { value: 'benefits', label: 'Benefícios', icon: Shield },
  { value: 'social', label: 'Redes Sociais', icon: Heart },
  { value: 'newsletter', label: 'Newsletter', icon: Mail },
  { value: 'institutional', label: 'Institucional', icon: Building2 }
] as const

const SectionIcons = {
  LayoutGrid, Image, Columns, Package, MessageSquare,
  Shield, Heart, Mail, Building2
} as const

type SectionType = typeof SECTION_TYPES[number]['value']

interface SectionFormData {
  id: string
  type: SectionType
  title: string
  enabled: boolean
  order: number
  config: Record<string, unknown>
}

export function AdminHomepagePage() {
  const { homepage, updateHomepage, reorderHomepageSections, addBanner, updateBanner, deleteBanner, products, updateStoreConfig } = useAppStore()

  const [editingSection, setEditingSection] = useState<SectionFormData | null>(null)
  const [editingBanner, setEditingBanner] = useState<typeof homepage.banners[0] | null>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [hero3DEnabled, setHero3DEnabled] = useState(homepage.hero.enable3D)
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleHero3DToggle = (enabled: boolean) => {
    setHero3DEnabled(enabled)
    updateHomepage({ hero: { ...homepage.hero, enable3D: enabled } })
    showToast('success', `Animação 3D ${enabled ? 'ativada' : 'desativada'}`)
  }

  /**
   * Persiste a configuracao atual da homepage no servidor.
   *
   * As edicoes individuais (onChange) ja aplicam no estado local de forma
   * imediata (UX fluida) e disparam `homepage:changed` para sincronizar
   * clientes em tempo real. Este botao confirma a persistencia no servidor:
   * envia a `homepage` completa dentro de `storeConfig` via
   * `PUT /api/store-config` (mesmo endpoint ja usado pelas configuracoes da
   * loja — nao eh necessario criar endpoint novo).
   */
  const saveHomepage = async () => {
    setSaving(true)
    try {
      await updateStoreConfig({ homepage })
      setLastSaved(new Date())
      showToast('success', 'Alteracoes da homepage salvas no servidor')
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao salvar homepage')
    } finally {
      setSaving(false)
    }
  }

  const openSectionEdit = (section: typeof homepage.sections[0]) => {
    setEditingSection({
      id: section.id,
      type: section.type,
      title: section.title,
      enabled: section.enabled,
      order: section.order,
      config: { ...section.config }
    })
  }

  const closeSectionEdit = () => setEditingSection(null)

  const handleSectionSave = () => {
    if (!editingSection) return
    updateHomepage({
      sections: homepage.sections.map(s =>
        s.id === editingSection.id
          ? { ...s, title: editingSection.title, enabled: editingSection.enabled, config: editingSection.config }
          : s
      )
    })
    showToast('success', 'Seção atualizada')
    closeSectionEdit()
  }

  const toggleSection = (id: string) => {
    updateHomepage({
      sections: homepage.sections.map(s =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      )
    })
    showToast('success', 'Seção atualizada')
  }

  const handleReorder = (newOrder: string[]) => {
    reorderHomepageSections(newOrder)
    showToast('success', 'Ordem das seções atualizada')
  }

  const openBannerEdit = (banner?: typeof homepage.banners[0]) => {
    setEditingBanner(banner ? { ...banner } : {
      id: '', image: '', link: '', alt: '', enabled: true, order: homepage.banners.length
    })
  }

  const closeBannerEdit = () => setEditingBanner(null)

  const handleBannerSave = () => {
    if (!editingBanner) return
    if (editingBanner.id) {
      updateBanner(editingBanner.id, editingBanner)
      showToast('success', 'Banner atualizado')
    } else {
      addBanner(editingBanner)
      showToast('success', 'Banner adicionado')
    }
    closeBannerEdit()
  }

  const handleBannerDelete = (id: string) => {
    if (!confirm('Excluir este banner?')) return
    deleteBanner(id)
    showToast('success', 'Banner excluído')
  }

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const validation = validateImage(file)
    if (!validation.valid) { showToast('error', validation.error || 'Arquivo inválido'); return }
    try {
      const compressed = await compressImage(file, { maxWidth: 1920, maxHeight: 1080, quality: 0.85 })
      updateHomepage({ hero: { ...homepage.hero, image: compressed.dataUrl } })
      showToast('success', 'Imagem do hero atualizada')
    } catch { showToast('error', 'Erro ao processar imagem') }
  }

  const heroConfig = homepage.hero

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
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Editor da Homepage</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Configure as seções da página inicial</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            disabled={saving}
            loading={saving}
            onClick={saveHomepage}
          >
            <Save className="h-4 w-4" strokeWidth={1.75} />
            Salvar Alterações da Homepage
          </Button>
          {lastSaved && (
            <span className="text-xs text-stone-mid dark:text-stone-soft">
              Salvo em {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {/* HERO CONFIG */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="mb-6 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
            <LayoutGrid className="h-5 w-5 text-gold" strokeWidth={1.75} />
            Configuração do Hero
          </h3>
        </div>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Título Principal</label>
              <input value={heroConfig.title} onChange={e => updateHomepage({ hero: { ...heroConfig, title: e.target.value } })} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Subtítulo</label>
              <input value={heroConfig.subtitle} onChange={e => updateHomepage({ hero: { ...heroConfig, subtitle: e.target.value } })} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">CTA Principal - Texto</label>
              <input value={heroConfig.ctaPrimary.text} onChange={e => updateHomepage({ hero: { ...heroConfig, ctaPrimary: { ...heroConfig.ctaPrimary, text: e.target.value } } })} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">CTA Principal - Link</label>
              <input value={heroConfig.ctaPrimary.link} onChange={e => updateHomepage({ hero: { ...heroConfig, ctaPrimary: { ...heroConfig.ctaPrimary, link: e.target.value } } })} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" placeholder="/catalogo" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">CTA Secundário - Texto</label>
              <input value={heroConfig.ctaSecondary.text} onChange={e => updateHomepage({ hero: { ...heroConfig, ctaSecondary: { ...heroConfig.ctaSecondary, text: e.target.value } } })} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">CTA Secundário - Link</label>
              <input value={heroConfig.ctaSecondary.link} onChange={e => updateHomepage({ hero: { ...heroConfig, ctaSecondary: { ...heroConfig.ctaSecondary, link: e.target.value } } })} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" placeholder="/novidades" />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-noir dark:text-ivory">Imagem de Fundo do Hero</label>
            <div className="flex items-center gap-3">
              {heroConfig.image && <img src={heroConfig.image} alt="Hero" className="h-20 w-40 rounded-lg object-cover" />}
              <label className="flex h-20 w-40 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gold/20 text-gold hover:bg-gold/10">
                <Image className="h-6 w-6" strokeWidth={1.75} />
                <input type="file" accept="image/*" hidden onChange={handleHeroImageUpload} />
              </label>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={hero3DEnabled} onChange={e => handleHero3DToggle(e.target.checked)} className="rounded border-gold/30" />
              <span className="text-sm text-noir dark:text-ivory">Ativar Animação 3D no Hero (anel giratório)</span>
            </label>
            {hero3DEnabled && <Badge variant="gold" size="sm">3D Ativo</Badge>}
          </div>
        </div>
      </motion.section>

      {/* BANNERS */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="mb-6 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
            <Image className="h-5 w-5 text-gold" strokeWidth={1.75} />
            Banners Rotativos
          </h3>
          <Button onClick={() => openBannerEdit()}><Plus className="h-4 w-4" strokeWidth={1.75} /> Novo Banner</Button>
        </div>

        <div className="space-y-3">
          {homepage.banners.length === 0 ? (
            <div className="py-8 text-center border-2 border-dashed border-gold/20 rounded-xl">
              <Image className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
              <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhum banner configurado</p>
            </div>
          ) : (
            homepage.banners.map((banner, index) => (
              <motion.div
                key={banner.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center gap-4 p-4 rounded-xl border border-gold/10 hover:bg-gold/5"
              >
                <GripVertical className="h-6 w-6 text-stone-mid cursor-grab" strokeWidth={1.5} />
                <img src={banner.image} alt={banner.alt} className="h-16 w-28 rounded-lg object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-noir dark:text-ivory truncate">{banner.alt || 'Banner'}</p>
                  <p className="text-sm text-stone-mid dark:text-stone-soft">{banner.link}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {banner.enabled ? <Badge variant="success" size="xs">Ativo</Badge> : <Badge variant="secondary" size="xs">Inativo</Badge>}
                    <span className="text-[11px] text-stone-mid">Ordem: {banner.order}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openBannerEdit(banner)}><Edit className="h-4 w-4" strokeWidth={1.75} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => handleBannerDelete(banner.id)} className="text-red"><Trash2 className="h-4 w-4" strokeWidth={1.75} /></Button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.section>

      {/* SECTIONS */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="mb-6 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
            <Columns className="h-5 w-5 text-gold" strokeWidth={1.75} />
            Seções da Página
          </h3>
          <span className="text-sm text-stone-mid dark:text-stone-soft">Arraste para reordenar · Clique para editar</span>
        </div>

        <div className="space-y-3">
          {homepage.sections.map((section, index) => (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={cn(
                'flex items-center gap-4 p-4 rounded-xl border transition-colors',
                section.enabled ? 'border-gold/15 bg-white/50' : 'border-gold/5 bg-white/20 opacity-60 dark:bg-noir-3/50'
              )}
            >
              <GripVertical className="h-6 w-6 text-stone-mid cursor-grab" strokeWidth={1.5} />
              <div className="flex items-center gap-3 w-12">
                {(() => {
                  const sectionDef = SECTION_TYPES.find(t => t.value === section.type)
                  if (!sectionDef) return null
                  const IconComponent = SectionIcons[sectionDef.icon as keyof typeof SectionIcons]
                  if (!IconComponent) return null
                  return (
                    <div className="h-8 w-8 flex items-center justify-center rounded-lg bg-gold/10 text-gold">
                      <IconComponent className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                  )
                })()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-noir dark:text-ivory truncate">{section.title}</p>
                  <Badge variant={section.enabled ? 'success' : 'secondary'} size="xs">
                    {section.enabled ? 'Ativa' : 'Oculta'}
                  </Badge>
                  <Badge variant="default" size="xs" className="ml-auto">Ordem: {section.order}</Badge>
                </div>
                <p className="text-sm text-stone-mid dark:text-stone-soft capitalize">{section.type}</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={section.enabled} onChange={() => toggleSection(section.id)} className="rounded border-gold/30" />
                  <span className="text-[11px] text-stone-mid">Visível</span>
                </label>
                <Button variant="outline" size="sm" onClick={() => openSectionEdit(section)}><Edit className="h-4 w-4" strokeWidth={1.75} /></Button>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* FEATURED PRODUCTS */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-4">
          <Star className="h-5 w-5 text-gold" strokeWidth={1.75} />
          Produtos em Destaque (Homepage)
        </h3>
        <p className="text-sm text-stone-mid dark:text-stone-soft mb-4">
          Selecione quais produtos aparecem na seção "Em Destaque" da homepage.
          Marcando <code className="px-1.5 py-0.5 rounded bg-gold/10 font-mono text-xs">featured: true</code> no produto.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          {products.filter(p => p.featured).map(p => (
            <div key={p.id} className="relative group rounded-xl border border-gold/15 bg-white/50 p-3 dark:border-gold/20 dark:bg-noir-3/50">
              <div className="aspect-square rounded-lg overflow-hidden bg-gold/5 mb-2">
                {p.thumbnail ? <img src={p.thumbnail} alt={p.name} className="h-full w-full object-cover" /> : <Package className="h-8 w-8 text-gold/40 mx-auto mt-2" strokeWidth={1.25} />}
              </div>
              <p className="truncate text-sm font-medium text-noir dark:text-ivory">{p.name}</p>
              <p className="text-[11px] text-stone-mid dark:text-stone-soft">{formatPrice(p.price)}</p>
            </div>
          ))}
          {products.filter(p => p.featured).length === 0 && (
            <div className="col-span-full py-8 text-center border-2 border-dashed border-gold/20 rounded-xl">
              <Star className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
              <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhum produto em destaque</p>
              <p className="text-[11px] text-stone-mid mt-1">Marque produtos como "Destaque" na edição do produto</p>
            </div>
          )}
        </div>
      </motion.section>

      {/* MODALS */}
      <AnimatePresence>
        {editingSection && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={closeSectionEdit}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">Editar Seção</h3>
                <button onClick={closeSectionEdit} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Título</label>
                  <input value={editingSection.title} onChange={e => setEditingSection({ ...editingSection, title: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" />
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={editingSection.enabled} onChange={e => setEditingSection({ ...editingSection, enabled: e.target.checked })} className="rounded border-gold/30" />
                    <span className="text-sm text-noir dark:text-ivory">Seção Visível</span>
                  </label>
                </div>
                <div className="pt-4 border-t border-gold/15 flex gap-3 justify-end">
                  <Button variant="outline" onClick={closeSectionEdit}>Cancelar</Button>
                  <Button onClick={handleSectionSave}><Save className="h-4 w-4" strokeWidth={1.75} /> Salvar</Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editingBanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={closeBannerEdit}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">{editingBanner.id ? 'Editar Banner' : 'Novo Banner'}</h3>
                <button onClick={closeBannerEdit} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-noir dark:text-ivory">Imagem</label>
                  <div className="flex items-center gap-3">
                    {editingBanner.image && <img src={editingBanner.image} alt="Preview" className="h-16 w-28 rounded-lg object-cover" />}
                    <label className="flex h-16 w-28 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gold/20 text-gold hover:bg-gold/10">
                      <Image className="h-6 w-6" strokeWidth={1.75} />
                      <input type="file" accept="image/*" hidden onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const validation = validateImage(file)
                        if (!validation.valid) { showToast('error', validation.error || 'Inválido'); return }
                        try {
                          const compressed = await compressImage(file, { maxWidth: 1200, maxHeight: 600, quality: 0.85 })
                          setEditingSection?.({ ...editingBanner!, image: compressed.dataUrl })
                          setEditingBanner(prev => prev ? { ...prev, image: compressed.dataUrl } : null)
                        } catch { showToast('error', 'Erro ao processar') }
                      }} />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Link de Destino</label>
                  <input value={editingBanner.link} onChange={e => setEditingBanner(prev => prev ? { ...prev, link: e.target.value } : null)} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" placeholder="/catalogo" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Alt Text (acessibilidade)</label>
                  <input value={editingBanner.alt} onChange={e => setEditingBanner(prev => prev ? { ...prev, alt: e.target.value } : null)} className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory" placeholder="Banner de promoção..." />
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={editingBanner.enabled} onChange={e => setEditingBanner(prev => prev ? { ...prev, enabled: e.target.checked } : null)} className="rounded border-gold/30" />
                    <span className="text-sm text-noir dark:text-ivory">Banner Ativo</span>
                  </label>
                </div>
                <div className="pt-4 border-t border-gold/15 flex gap-3 justify-end">
                  <Button variant="outline" onClick={closeBannerEdit}>Cancelar</Button>
                  <Button onClick={handleBannerSave}><Save className="h-4 w-4" strokeWidth={1.75} /> {editingBanner.id ? 'Salvar' : 'Adicionar'}</Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

