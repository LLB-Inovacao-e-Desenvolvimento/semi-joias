// @ts-nocheck
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Upload, Image, Search, Trash2, Eye, Download,
  Check, X, Tag, Package
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { compressImage, validateImage } from '@/lib/image-utils'

type MediaType = 'all' | 'product' | 'category' | 'homepage' | 'banner' | 'unused'

export function AdminMediaPage() {
  const { media, addMedia, deleteMedia, updateMedia, products, categories, homepage } = useAppStore()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<MediaType>('all')
  const [showUpload, setShowUpload] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [selectedMedia, setSelectedMedia] = useState<typeof media[0] | null>(null)

  const mediaWithUsage = useMemo(() => {
    return media.map(m => {
      let usedBy: string[] = []
      if (m.usedBy.length) {
        m.usedBy.forEach(u => {
          if (u.type === 'product') {
            const p = products.find(pr => pr.id === u.refId)
            usedBy.push(`Produto: ${p?.name || u.refId}`)
          } else if (u.type === 'category') {
            const c = categories.find(ca => ca.id === u.refId)
            usedBy.push(`Categoria: ${c?.name || u.refId}`)
          } else if (u.type === 'homepage') {
            usedBy.push('Homepage')
          } else if (u.type === 'banner') {
            const b = homepage.banners.find(ba => ba.id === u.refId)
            usedBy.push(`Banner: ${b?.alt || u.refId}`)
          }
        })
      }
      return { ...m, usedByDisplay: usedBy }
    })
  }, [media, products, categories, homepage])

  const filteredMedia = useMemo(() => {
    let result = [...mediaWithUsage]
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(m =>
        m.name.toLowerCase().includes(s) ||
        m.tags.some(t => t.toLowerCase().includes(s)) ||
        m.usedByDisplay.some(u => u.toLowerCase().includes(s))
      )
    }
    if (typeFilter !== 'all') {
      if (typeFilter === 'unused') {
        result = result.filter(m => m.usedBy.length === 0)
      } else {
        result = result.filter(m => m.usedBy.some(u => u.type === typeFilter))
      }
    }
    return result
  }, [mediaWithUsage, search, typeFilter])

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    setUploading(true)
    let success = 0
    for (const file of files) {
      const validation = validateImage(file)
      if (!validation.valid) continue

      try {
        const compressed = await compressImage(file, { maxWidth: 1920, maxHeight: 1920, quality: 0.8 })
        addMedia({
          name: file.name,
          mime: compressed.blob.type,
          size: compressed.size,
          width: compressed.width,
          height: compressed.height,
          dataUrl: compressed.dataUrl,
          alt: '',
          tags: [],
          usedBy: []
        })
        success++
      } catch {}
    }
    showToast('success', `${success} imagem(ns) enviada(s)`)
    setUploading(false)
    setShowUpload(false)
    e.target.value = ''
  }

  const handleDelete = (id: string) => {
    const m = media.find(m => m.id === id)
    if (m?.usedBy.length) {
      showToast('error', 'Mídia está em uso, não pode ser excluída')
      return
    }
    if (!confirm('Excluir esta imagem?')) return
    deleteMedia(id)
    showToast('success', 'Imagem excluída')
  }

  const openDetails = (m: typeof media[0]) => setSelectedMedia(m)
  const closeDetails = () => setSelectedMedia(null)

  const typeLabels: Record<MediaType, string> = {
    all: 'Todas', product: 'Produtos', category: 'Categorias',
    homepage: 'Homepage', banner: 'Banners', unused: 'Não Usadas'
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
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Biblioteca de Mídia</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Gerencie todas as imagens do sistema</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowUpload(true)}>
            <Upload className="h-4 w-4" strokeWidth={1.75} /> Enviar Imagens
          </Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-mid" strokeWidth={1.75} />
            <input
              type="search"
              placeholder="Buscar por nome, tags, uso..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
            />
          </div>
          <div className="flex gap-2">
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as MediaType)} className="px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory">
              {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filteredMedia.length === 0 ? (
            <div className="col-span-full py-12 text-center">
              <Image className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
              <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhuma imagem encontrada</p>
            </div>
          ) : (
            filteredMedia.map(m => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="group relative rounded-xl border border-gold/10 bg-white dark:border-gold/20 dark:bg-noir-3 overflow-hidden"
              >
                <div className="aspect-square relative overflow-hidden bg-gold/5">
                  <img src={m.dataUrl} alt={m.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  {m.usedBy.length === 0 && (
                    <div className="absolute top-2 left-2">
                      <Badge variant="warning" size="xs">Não usada</Badge>
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-2">
                  <p className="truncate text-sm font-medium text-noir dark:text-ivory">{m.name}</p>
                  <div className="flex flex-wrap gap-1">
                    <Badge variant="default" size="xs">{Math.round(m.width)}x{Math.round(m.height)}</Badge>
                    <Badge variant="default" size="xs">{(m.size / 1024).toFixed(1)} KB</Badge>
                    {m.usedBy.length > 0 && (
                      <Badge variant="success" size="xs">{m.usedBy.length} uso(s)</Badge>
                    )}
                  </div>
                  {m.usedByDisplay.length > 0 && (
                    <p className="text-[10px] text-stone-mid dark:text-stone-soft truncate" title={m.usedByDisplay.join(', ')}>
                      {m.usedByDisplay.slice(0, 2).join(', ')}{m.usedByDisplay.length > 2 && '...'}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-1 pt-1">
                    <Button variant="ghost" size="sm" onClick={() => openDetails(m)} aria-label="Ver detalhes"><Eye className="h-4 w-4" strokeWidth={1.75} /></Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(m.id)} disabled={m.usedBy.length > 0} className="text-red" aria-label="Excluir"><Trash2 className="h-4 w-4" strokeWidth={1.75} /></Button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={() => setShowUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">Enviar Imagens</h3>
                <button onClick={() => setShowUpload(false)} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <div className="p-5 space-y-4">
                <label className={cn(
                  'flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-8 cursor-pointer transition-colors',
                  uploading ? 'border-gold/30 bg-gold/5' : 'border-gold/20 hover:border-gold hover:bg-gold/5'
                )}>
                  <Upload className="h-12 w-12 text-gold" strokeWidth={1.5} />
                  <p className="text-center text-stone-mid dark:text-stone-soft">
                    Arraste imagens aqui ou clique para selecionar
                    <br />
                    <span className="text-[11px]">Máx 10MB · JPEG, PNG, WebP · Compressão automática</span>
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={handleUpload}
                    disabled={uploading}
                  />
                </label>
                {uploading && <div className="text-center text-sm text-stone-mid">Processando imagens...</div>}
                <div className="flex gap-3">
                  <Button variant="outline" className="flex-1" onClick={() => setShowUpload(false)} disabled={uploading}>Cancelar</Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={closeDetails}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">Detalhes da Imagem</h3>
                <button onClick={closeDetails} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="aspect-video rounded-xl overflow-hidden bg-gold/5">
                  <img src={selectedMedia.dataUrl} alt={selectedMedia.name} className="h-full w-full object-contain" />
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-stone-mid">Nome</span><span className="font-medium text-noir dark:text-ivory">{selectedMedia.name}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Dimensões</span><span className="font-medium text-noir dark:text-ivory">{selectedMedia.width}x{selectedMedia.height}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Tamanho</span><span className="font-medium text-noir dark:text-ivory">{(selectedMedia.size / 1024).toFixed(1)} KB</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Tipo</span><span className="font-medium text-noir dark:text-ivory">{selectedMedia.mime}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Alt text</span><span className="font-medium text-noir dark:text-ivory">{selectedMedia.alt || '—'}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Tags</span><span className="font-medium text-noir dark:text-ivory">{selectedMedia.tags.join(', ') || '—'}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Usada em</span><span className="font-medium text-noir dark:text-ivory">{selectedMedia.usedByDisplay.join(', ') || 'Não usada'}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Enviada em</span><span className="font-medium text-noir dark:text-ivory">{new Date(selectedMedia.createdAt).toLocaleString('pt-BR')}</span></div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="outline" className="flex-1" onClick={closeDetails}>Fechar</Button>
                  <Button variant="outline" className="flex-1" onClick={() => {
                    const a = document.createElement('a')
                    a.href = selectedMedia.dataUrl
                    a.download = selectedMedia.name
                    a.click()
                  }}><Download className="h-4 w-4" strokeWidth={1.75} /> Baixar</Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

import { CheckCircle, AlertCircle } from 'lucide-react'

