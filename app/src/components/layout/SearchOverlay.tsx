import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Search } from 'lucide-react'
import { PRODUCTS } from '@/data/products'
import { SUBCATEGORIES } from '@/config/navigation'
import { formatPrice } from '@/utils/format'
import { productThumbSrcSet } from '@/data/images'
import type { Product } from '@/types'
import { cn } from '@/utils/cn'

interface SearchOverlayProps {
  onClose: () => void
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function SearchOverlay({ onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<Product[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    inputRef.current?.focus()
    try {
      const stored = localStorage.getItem('joias-recent-searches')
      if (stored) {
        const ids = JSON.parse(stored) as string[]
        setRecent(PRODUCTS.filter((p) => ids.includes(p.id)).slice(0, 4))
      }
    } catch {
      setRecent([])
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const normalized = normalize(query)

  const matches = query
    ? PRODUCTS.filter(
        (p) =>
          normalize(p.name).includes(normalized) ||
          normalize(p.category).includes(normalized) ||
          normalize(p.subcategory).includes(normalized) ||
          p.tags.some((t) => normalize(t).includes(normalized)) ||
          p.sku.toLowerCase().includes(normalized),
      ).slice(0, 8)
    : []

  const categoryMatches = query
    ? SUBCATEGORIES.filter((s) => normalize(s.name).includes(normalized)).slice(0, 4)
    : []

  const goTo = (path: string) => {
    onClose()
    navigate(path)
  }

  const remember = (productId: string) => {
    try {
      const stored = localStorage.getItem('joias-recent-searches')
      const ids = stored ? (JSON.parse(stored) as string[]) : []
      const next = [productId, ...ids.filter((id) => id !== productId)].slice(0, 6)
      localStorage.setItem('joias-recent-searches', JSON.stringify(next))
    } catch {
      /* storage indisponível */
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[80] overflow-y-auto bg-noir/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Buscar produtos"
    >
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-6 pt-[10dvh] pb-16 [padding-bottom:calc(env(safe-area-inset-bottom)+4rem)]">
        <div className="relative">
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches.length > 0) {
                remember(matches[0].id)
                goTo(`/catalogo?busca=${encodeURIComponent(query)}`)
              }
            }}
            placeholder="Buscar por produto, categoria ou ocasião..."
            className="w-full border-b border-gold/40 bg-transparent pb-4 font-display text-2xl text-ivory placeholder:text-stone-soft/50 focus:border-gold focus:outline-none md:text-3xl"
            aria-label="Buscar produtos"
          />
          <Search
            className="absolute right-0 bottom-4 h-6 w-6 text-gold"
            strokeWidth={1.5}
          />
        </div>

        {query === '' && recent.length > 0 && (
          <section className="mt-10">
            <h3 className="mb-4 text-[10px] font-medium tracking-[0.3em] text-stone-soft uppercase">
              Buscas recentes
            </h3>
            <ul className="space-y-3">
              {recent.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      remember(p.id)
                      goTo(`/produto/${p.slug}`)
                    }}
                    className="flex w-full items-center gap-4 text-left transition-colors hover:text-gold"
                  >
                    <img
                      src={p.thumbnail}
                      alt=""
                      srcSet={productThumbSrcSet(p.slug)}
                      sizes="48px"
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                    <div>
                      <p className="font-display text-sm text-ivory">{p.name}</p>
                      <p className="text-xs text-stone-soft">{p.subcategory}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {query !== '' && matches.length === 0 && categoryMatches.length === 0 && (
          <p className="mt-10 text-center font-display text-lg text-stone-soft">
            Nenhum resultado para &ldquo;{query}&rdquo;
          </p>
        )}

        {query !== '' && matches.length > 0 && (
          <section className="mt-10">
            <h3 className="mb-4 text-[10px] font-medium tracking-[0.3em] text-stone-soft uppercase">
              Produtos
            </h3>
            <ul className="space-y-3">
              {matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      remember(p.id)
                      goTo(`/produto/${p.slug}`)
                    }}
                    className={cn(
                      'flex w-full items-center gap-4 rounded-xl p-2 text-left transition-colors',
                      'hover:bg-white/5',
                    )}
                  >
                    <img
                      src={p.thumbnail}
                      alt=""
                      srcSet={productThumbSrcSet(p.slug)}
                      sizes="56px"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-display text-sm text-ivory">{p.name}</p>
                      <p className="text-xs text-stone-soft">
                        {p.category} · {p.subcategory}
                      </p>
                    </div>
                    <span className="text-sm font-medium text-gold">
                      {formatPrice(p.price)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => goTo(`/catalogo?busca=${encodeURIComponent(query)}`)}
              className="mt-4 text-sm text-gold underline-offset-4 hover:underline"
            >
              Ver todos os resultados no catálogo
            </button>
          </section>
        )}

        {query !== '' && categoryMatches.length > 0 && (
          <section className="mt-8">
            <h3 className="mb-4 text-[10px] font-medium tracking-[0.3em] text-stone-soft uppercase">
              Categorias
            </h3>
            <div className="flex flex-wrap gap-3">
              {categoryMatches.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(`/catalogo?subcategoria=${s.id}`)}
                  className="rounded-full border border-gold/30 px-4 py-2 text-sm text-ivory transition-colors hover:border-gold hover:text-gold"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </motion.div>
  )
}