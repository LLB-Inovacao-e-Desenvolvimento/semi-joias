import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { CATEGORIES, SUBCATEGORIES } from '@/config/navigation'
import { ProductGridShopee, ProductGridShopeeDesktop } from '@/components/product/ProductGridShopee'
import { useFavoritesStore } from '@/stores/favorites'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/utils/cn'
import type { Category, Subcategory } from '@/types'

type SortOption =
  | 'recent'
  | 'best-sellers'
  | 'price-asc'
  | 'price-desc'
  | 'name-asc'
  | 'name-desc'

const SORT_OPTIONS: Array<{ id: SortOption; label: string }> = [
  { id: 'recent', label: 'Mais recentes' },
  { id: 'best-sellers', label: 'Mais vendidos' },
  { id: 'price-asc', label: 'Menor preço' },
  { id: 'price-desc', label: 'Maior preço' },
  { id: 'name-asc', label: 'Nome A-Z' },
  { id: 'name-desc', label: 'Nome Z-A' },
]

export function CatalogPage({ initialCategory }: { initialCategory?: string }) {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000])
  const favIds = useFavoritesStore((s) => s.ids)
  const reduce = useReducedMotion()
  const { products: storeProducts, hydrateCatalog } = useAppStore()

  useEffect(() => {
    void hydrateCatalog()
  }, [hydrateCatalog])

  const category = (params.get('categoria') as Category | null) ?? initialCategory ?? ''
  const subcategory = (params.get('subcategoria') as Subcategory | null) ?? ''
  const query = params.get('q') ?? ''
  const promotion = params.get('promocao') === 'true'
  const inStock = params.get('disponivel') === 'true'
  const favoritesOnly = params.get('favoritos') === 'true'
  const sort = (params.get('ordenacao') as SortOption | null) ?? 'recent'

  const pageTitle = query
    ? `Busca por "${query}"`
    : category && subcategory
      ? `${subcategory} — ${category}`
      : category
        ? category
        : favoritesOnly
          ? 'Meus favoritos'
          : 'Catálogo completo'
  usePageMeta(pageTitle, `Explore ${pageTitle} na nossa coleção de joias, semi joias e perfumes.`)

  const updateParam = (key: string, value: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }

  useEffect(() => {
    if (!filtersOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFiltersOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [filtersOpen])

  const subcats = useMemo(
    () => SUBCATEGORIES.filter((s) => !category || s.category === category),
    [category],
  )

  const products = useMemo(() => {
    const normalizedQuery = query
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')

    let result = storeProducts.filter((p) => {
      if (category && p.category !== category) return false
      if (subcategory && p.subcategory !== subcategory) return false
      if (promotion && !p.promotion) return false
      if (inStock && p.stock <= 0) return false
      if (favoritesOnly && !favIds.includes(p.id)) return false
      if (p.price < priceRange[0] || p.price > priceRange[1]) return false
      if (query) {
        const haystack = `${p.name} ${p.category} ${p.subcategory} ${p.sku} ${p.tags.join(' ')} ${p.brand ?? ''}`.toLowerCase()
        if (!haystack.includes(normalizedQuery)) return false
      }
      return true
    })

    result = [...result].sort((a, b) => {
      switch (sort) {
        case 'best-sellers':
          return Number(b.bestSeller) - Number(a.bestSeller)
        case 'price-asc':
          return a.price - b.price
        case 'price-desc':
          return b.price - a.price
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'name-desc':
          return b.name.localeCompare(a.name)
        default:
          return b.createdAt.localeCompare(a.createdAt)
      }
    })

    return result
  }, [storeProducts, category, subcategory, query, promotion, inStock, favoritesOnly, favIds, priceRange, sort])

  const clearAll = () => {
    setParams({}, { replace: true })
    setPriceRange([0, 5000])
  }

  const hasActiveFilters =
    Boolean(category || subcategory || query || promotion || inStock || favoritesOnly || sort !== 'recent')

  const activeCategory = CATEGORIES.find((c) => c.id === category)
  const title = activeCategory?.name ?? (query ? `Resultados para "${query}"` : 'Catálogo completo')

  const FilterPanel = (
    <div className="space-y-7">
      <div>
        <h3 className="text-[11px] font-semibold tracking-[0.22em] text-noir uppercase dark:text-ivory">
          Categoria
        </h3>
        <div className="mt-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              setParams((prev) => {
                const next = new URLSearchParams(prev)
                next.delete('categoria')
                next.delete('subcategoria')
                return next
              }, { replace: true })
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
              !category
                ? 'bg-gold/10 font-medium text-gold'
                : 'text-stone-mid hover:bg-gold/5 dark:text-stone-soft',
            )}
          >
            Todas
            <span className="text-xs text-stone-mid">{storeProducts.length}</span>
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setParams((prev) => {
                  const next = new URLSearchParams(prev)
                  next.set('categoria', c.id)
                  next.delete('subcategoria')
                  return next
                }, { replace: true })
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                category === c.id
                  ? 'bg-gold/10 font-medium text-gold'
                  : 'text-stone-mid hover:bg-gold/5 dark:text-stone-soft',
              )}
            >
              {c.name}
              <span className="text-xs text-stone-mid">
                {storeProducts.filter((p) => p.category === c.id).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-[11px] font-semibold tracking-[0.22em] text-noir uppercase dark:text-ivory">
          Subcategoria
        </h3>
        <div className="mt-3 space-y-1">
          {subcats.map((s) => (
            <button
              key={`${s.category}-${s.id}`}
              type="button"
              onClick={() => updateParam('subcategoria', subcategory === s.id ? '' : s.id)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                subcategory === s.id
                  ? 'bg-gold/10 font-medium text-gold'
                  : 'text-stone-mid hover:bg-gold/5 dark:text-stone-soft',
              )}
            >
              {s.name}
              <span className="text-xs text-stone-mid">
                {storeProducts.filter((p) => p.subcategory === s.id).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-[11px] font-semibold tracking-[0.22em] text-noir uppercase dark:text-ivory">
          Faixa de preço
        </h3>
        <div className="mt-3 flex items-center justify-between text-xs text-stone-mid">
          <span>{priceRange[0].toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
          <span>{priceRange[1].toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
        </div>
        <div className="mt-3 space-y-3">
          <label className="block">
            <span className="sr-only">Preço mínimo</span>
            <input
              type="range"
              min={0}
              max={5000}
              step={50}
              value={priceRange[0]}
              onChange={(e) =>
                setPriceRange([Math.min(Number(e.target.value), priceRange[1]), priceRange[1]])
              }
              className="w-full accent-gold"
            />
          </label>
          <label className="block">
            <span className="sr-only">Preço máximo</span>
            <input
              type="range"
              min={0}
              max={5000}
              step={50}
              value={priceRange[1]}
              onChange={(e) =>
                setPriceRange([priceRange[0], Math.max(Number(e.target.value), priceRange[0])])
              }
              className="w-full accent-gold"
            />
          </label>
        </div>
      </div>

      <div>
        <h3 className="text-[11px] font-semibold tracking-[0.22em] text-noir uppercase dark:text-ivory">
          Disponibilidade
        </h3>
        <div className="mt-3 space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-mid dark:text-stone-soft">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => updateParam('disponivel', e.target.checked ? 'true' : '')}
              className="h-4 w-4 accent-gold"
            />
            Somente em estoque
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-mid dark:text-stone-soft">
            <input
              type="checkbox"
              checked={promotion}
              onChange={(e) => updateParam('promocao', e.target.checked ? 'true' : '')}
              className="h-4 w-4 accent-gold"
            />
            Em promoção
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-mid dark:text-stone-soft">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(e) => updateParam('favoritos', e.target.checked ? 'true' : '')}
              className="h-4 w-4 accent-gold"
            />
            Só meus favoritos
          </label>
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAll}
          className="flex w-full items-center justify-center gap-2 rounded-xl border hairline px-4 py-2.5 text-sm font-medium text-stone-mid transition-colors hover:border-gold hover:text-gold"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          Limpar todos os filtros
        </button>
      )}
    </div>
  )

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10 flex flex-wrap items-end justify-between gap-6"
      >
        <div>
          <p className="eyebrow">Catálogo</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-stone-mid">
            {products.length} {products.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="btn-outline lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
            Filtros
          </button>

          <div className="relative">
            <select
              value={sort}
              onChange={(e) => updateParam('ordenacao', e.target.value === 'recent' ? '' : e.target.value)}
              className="input-lux appearance-none pr-10"
              aria-label="Ordenar produtos"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-stone-mid"
              strokeWidth={1.75}
            />
          </div>
        </div>
      </motion.div>

      {(query || category || subcategory) && (
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {query && (
            <button
              type="button"
              onClick={() => updateParam('q', '')}
              className="flex items-center gap-1.5 rounded-full border hairline px-3 py-1.5 text-xs text-stone-mid hover:border-gold hover:text-gold"
            >
              “{query}” <X className="h-3 w-3" strokeWidth={2} />
            </button>
          )}
          {category && (
            <button
              type="button"
              onClick={() => updateParam('categoria', '')}
              className="flex items-center gap-1.5 rounded-full border hairline px-3 py-1.5 text-xs text-stone-mid hover:border-gold hover:text-gold"
            >
              {activeCategory?.name} <X className="h-3 w-3" strokeWidth={2} />
            </button>
          )}
          {subcategory && (
            <button
              type="button"
              onClick={() => updateParam('subcategoria', '')}
              className="flex items-center gap-1.5 rounded-full border hairline px-3 py-1.5 text-xs text-stone-mid hover:border-gold hover:text-gold"
            >
              {SUBCATEGORIES.find((s) => s.id === subcategory && s.category === category)?.name ??
                subcategory}{' '}
              <X className="h-3 w-3" strokeWidth={2} />
            </button>
          )}
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="sticky top-28 hidden h-fit max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-2xl border hairline bg-white/50 p-6 dark:bg-noir-2/50 lg:block">
          {FilterPanel}
        </aside>

        <div>
          <ProductGridShopee products={products} showScrollHint={false} />
        </div>
      </div>

      <AnimatePresence>
        {filtersOpen && (
          <div
            className="fixed inset-0 z-[70] bg-noir/60 backdrop-blur-sm lg:hidden"
            onClick={() => setFiltersOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Filtros"
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
              className="absolute inset-y-0 left-0 w-full max-w-sm overflow-y-auto bg-ivory p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] dark:bg-noir-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-8 flex items-center justify-between">
                <h2 className="font-display text-xl text-noir dark:text-ivory">Filtros</h2>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-stone-mid hover:text-gold lg:h-9 lg:w-9"
                  aria-label="Fechar filtros"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>
              {FilterPanel}
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="btn-gold mt-8 w-full"
              >
                Ver {products.length} resultados
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default CatalogPage