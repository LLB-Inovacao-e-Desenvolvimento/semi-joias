// @ts-nocheck
import { useState, useRef, useMemo, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Plus, Edit, Trash2, Save, X, Image, GripVertical,
  LayoutGrid, Columns, Star, MessageSquare,
  Mail, Building2, Heart, Shield,
  Package, CheckCircle, AlertCircle,
  ChevronUp, ChevronDown
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'
import { compressImage, validateImage } from '@/lib/image-utils'
import {
  PRODUCTS_SOURCES,
  computeDropIndex,
  moveSectionToIndex,
} from '@/components/home/homepage-sections'

const SECTION_TYPES = [
  { value: 'hero', label: 'Hero', icon: LayoutGrid },
  { value: 'banners', label: 'Banners', icon: Image },
  { value: 'categories', label: 'Categorias', icon: Columns },
  { value: 'products', label: 'Produtos', icon: Package },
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

/** Rotulos das origens de produtos, no editor e na vitrine. */
const PRODUCTS_SOURCE_LABELS: Record<string, string> = {
  featured: 'Em destaque (produtos marcados como destaque)',
  bestseller: 'Mais vendidos',
  new: 'Novidades',
  promotion: 'Ofertas / promoções',
}

interface SectionFormData {
  id: string
  type: SectionType
  title: string
  enabled: boolean
  order: number
  config: Record<string, unknown>
}

export function AdminHomepagePage() {
  const { homepage, updateHomepage, reorderHomepageSections, addBanner, updateBanner, deleteBanner, products, updateStoreConfig, configHydrated } = useAppStore()

  const [editingSection, setEditingSection] = useState<SectionFormData | null>(null)
  const [editingBanner, setEditingBanner] = useState<typeof homepage.banners[0] | null>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)

  /**
   * Arraste das secoes.
   *
   * `dragId` e a secao que esta sendo arrastada; `previewIds` e a ordem
   * mostrada DURANTE o arraste (a lista se reordena em tempo real). Ao
   * soltar, a ordem definitiva vai para o store (`reorderHomepageSections`),
   * que reescreve `order` como 1..n.
   *
   * A implementacao usa eventos de PONTEIRO (`pointerdown/move/up`) em vez da
   * HTML5 Drag and Drop: a mesma funciona com mouse E com toque (celular),
   * e nao exige nenhuma dependencia nova no projeto.
   */
  const [dragId, setDragId] = useState<string | null>(null)
  const [previewIds, setPreviewIds] = useState<string[] | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  /** Estado do arraste em andamento (fonte de verdade fora do React). */
  const dragRef = useRef<{ id: string; pointerId: number; baseIds: string[] } | null>(null)
  /** Ordem mostrada no preview (mesma coisa que `previewIds`, mas sem
   *  depender do ciclo de render para os listeners de `window`). */
  const previewIdsRef = useRef<string[] | null>(null)

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }, [])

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

  const handleReorder = useCallback((newOrder: string[]) => {
    reorderHomepageSections(newOrder)
    showToast('success', 'Ordem atualizada · salve para publicar')
  }, [reorderHomepageSections, showToast])

  /**
   * Ids na ordem SALVA (campo `order`), que e a ordem em que a home publica
   * renderiza. Nao usar a posicao crua do array: configs antigas podem ter
   * o array fora de ordem.
   */
  const savedOrderIds = useMemo(
    () => [...homepage.sections]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map(s => s.id),
    [homepage.sections]
  )

  /**
   * Move uma secao uma posicao para cima/para baixo.
   *
   * A home publica renderiza as secoes na ordem de `homepage.sections`
   * (ordenada por `order`), entao mover aqui muda o site de verdade.
   */
  const moveSection = (id: string, direction: -1 | 1) => {
    const ids = savedOrderIds
    const index = ids.indexOf(id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= ids.length) return
    const next = [...ids]
    next.splice(index, 1)
    next.splice(target, 0, id)
    handleReorder(next)
  }

  /**
   * Secoes na ordem exibida: a ordem de preview durante o arraste ou, fora
   * dele, a ordem salva no store.
   */
  const orderedSections = useMemo(() => {
    const ids = previewIds ?? savedOrderIds
    const byId = new Map(homepage.sections.map(s => [s.id, s]))
    return ids.map(id => byId.get(id)).filter(Boolean) as typeof homepage.sections
  }, [previewIds, savedOrderIds, homepage.sections])

  /** Inicia o arraste. So a alca (GripVertical) inicia — o resto da linha
   *  continua clicavel (checkbox de visibilidade e botoes). */
  const handleDragStart = (event: React.PointerEvent<HTMLButtonElement>, sectionId: string) => {
    if (event.button !== undefined && event.button !== 0) return
    event.preventDefault()

    const baseIds = savedOrderIds
    dragRef.current = { id: sectionId, pointerId: event.pointerId, baseIds }
    previewIdsRef.current = baseIds
    setDragId(sectionId)
    setPreviewIds(baseIds)
    // `preventDefault` impede o foco automatico: focamos manualmente para
    // que o teclado (setas) continue valendo depois do arraste.
    try { event.currentTarget.focus() } catch { /* ignora */ }
  }

  /** Grava a ordem final (fim do arraste). */
  const finishDrag = useCallback(() => {
    const state = dragRef.current
    const finalIds = previewIdsRef.current

    dragRef.current = null
    previewIdsRef.current = null
    setDragId(null)
    setPreviewIds(null)

    if (!state || !finalIds) return
    if (finalIds.join('|') === state.baseIds.join('|')) return
    handleReorder(finalIds)
  }, [handleReorder])

  /** Cancela o arraste sem salvar (ponteiro interrompido, por exemplo). */
  const cancelDrag = useCallback(() => {
    dragRef.current = null
    previewIdsRef.current = null
    setDragId(null)
    setPreviewIds(null)
  }, [])

  /**
   * Listeners do arraste.
   *
   * Sao ligados na `window` (e nao apenas no botao da alca) para que o
   * arraste continue funcionando quando o ponteiro sai da alca — que e o
   * caso normal de um "drag".
   */
  useEffect(() => {
    if (!dragId) return

    const handleMove = (event: PointerEvent) => {
      const state = dragRef.current
      if (!state || state.pointerId !== event.pointerId) return
      if (event.cancelable) event.preventDefault()

      const container = listRef.current
      if (!container) return

      const rows = Array.from(container.querySelectorAll<HTMLElement>('[data-section-id]')).map(el => {
        const rect = el.getBoundingClientRect()
        return { id: el.dataset.sectionId ?? '', top: rect.top, height: rect.height }
      })

      const currentIds = previewIdsRef.current ?? state.baseIds
      const insertIndex = computeDropIndex(rows, currentIds, state.id, event.clientY)
      const next = moveSectionToIndex(currentIds, state.id, insertIndex)
      if (next.join('|') !== currentIds.join('|')) {
        previewIdsRef.current = next
        setPreviewIds(next)
      }
    }

    const handleUp = (event: PointerEvent) => {
      const state = dragRef.current
      if (!state || state.pointerId !== event.pointerId) return
      finishDrag()
    }

    const handleCancel = () => cancelDrag()

    window.addEventListener('pointermove', handleMove, { passive: false })
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleCancel)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleCancel)
    }
  }, [dragId, finishDrag, cancelDrag])

  const openBannerEdit = (banner?: typeof homepage.banners[0]) => {
    setEditingBanner(banner ? { ...banner } : {
      id: '', image: '', link: '', alt: '', enabled: true,
      order: homepage.banners.length
        ? Math.max(...homepage.banners.map(b => b.order)) + 1
        : 0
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

  /**
   * Antes de a configuracao chegar do servidor, o editor mostraria os valores
   * padrao (ou do cache local) e sobrescreveria o que o admin comecou a
   * digitar. Por isso o formulario so aparece depois da hidratacao.
   */
  if (!configHydrated) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-sm text-stone-mid dark:text-stone-soft">
          Carregando configuracao da homepage...
        </p>
      </div>
    )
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
              msg.type === 'success'
                ? 'border-emerald-600/30 bg-emerald-600/10 text-emerald-600'
                : 'border-red-600/30 bg-red-600/10 text-red-600'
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
          <span className="text-sm text-stone-mid dark:text-stone-soft">
            A home pública renderiza estas seções na ordem abaixo · arraste pela alça ou use as setas para reordenar
          </span>
        </div>

        <div ref={listRef} className="space-y-3">
          {orderedSections.map((section, index) => (
            <motion.div
              key={section.id}
              data-section-id={section.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={cn(
                'flex items-center gap-4 p-4 rounded-xl border transition-colors',
                section.enabled ? 'border-gold/15 bg-white/50' : 'border-gold/5 bg-white/20 opacity-60 dark:bg-noir-3/50',
                dragId === section.id && 'border-gold/60 bg-white/80 shadow-lg shadow-black/10 dark:bg-noir-3/80'
              )}
            >
              <button
                type="button"
                onPointerDown={e => handleDragStart(e, section.id)}
                onKeyDown={e => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault()
                    moveSection(section.id, e.key === 'ArrowUp' ? -1 : 1)
                  }
                }}
                aria-label={`Arrastar seção ${section.title}`}
                title="Arraste para reordenar (ou use as setas do teclado)"
                className={cn(
                  'flex h-8 w-6 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded text-stone-mid transition-colors hover:text-gold active:cursor-grabbing',
                  dragId === section.id && 'cursor-grabbing text-gold'
                )}
              >
                <GripVertical className="h-6 w-6" strokeWidth={1.5} />
              </button>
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
                  <Badge variant="default" size="xs" className="ml-auto">Ordem: {index + 1}</Badge>
                </div>
                <p className="text-sm text-stone-mid dark:text-stone-soft capitalize">{section.type}</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={section.enabled} onChange={() => toggleSection(section.id)} className="rounded border-gold/30" />
                  <span className="text-[11px] text-stone-mid">Visível</span>
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => moveSection(section.id, -1)}
                  disabled={index === 0}
                  aria-label="Mover para cima"
                >
                  <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => moveSection(section.id, 1)}
                  disabled={index === orderedSections.length - 1}
                  aria-label="Mover para baixo"
                >
                  <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                </Button>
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

                {editingSection.type === 'products' && (
                  <div className="space-y-4 border-t border-gold/15 pt-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Origem dos produtos</label>
                      <select
                        value={String(editingSection.config.source ?? 'featured')}
                        onChange={e => setEditingSection({
                          ...editingSection,
                          config: { ...editingSection.config, source: e.target.value },
                        })}
                        className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
                      >
                        {PRODUCTS_SOURCES.map(source => (
                          <option key={source} value={source}>{PRODUCTS_SOURCE_LABELS[source]}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Quantidade de produtos</label>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={Number(editingSection.config.limit ?? 8)}
                        onChange={e => setEditingSection({
                          ...editingSection,
                          config: { ...editingSection.config, limit: Number(e.target.value) },
                        })}
                        className="w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
                      />
                    </div>
                    <p className="text-[11px] text-stone-mid dark:text-stone-soft">
                      Esta seção é o ÚNICO bloco de produtos que ela gera. Antes, o componente fixo
                      renderizava três blocos (mais vendidos, novidades e ofertas) de uma vez.
                    </p>
                  </div>
                )}

                {editingSection.type !== 'products' && (
                  <p className="text-[11px] text-stone-mid dark:text-stone-soft">
                    Esta seção não tem opções adicionais de configuração.
                  </p>
                )}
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

