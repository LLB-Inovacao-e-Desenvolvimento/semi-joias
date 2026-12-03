import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useReducedMotion, AnimatePresence } from 'motion/react'
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  Share2,
  ShoppingBag,
  Truck,
  ShieldCheck,
  RotateCcw,
  X,
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { useRecentStore } from '@/stores/recent'
import { useReviewsStore } from '@/stores/reviews'
import { useToastStore } from '@/stores/toast'
import { STORE } from '@/config/store'
import { formatPrice, formatInstallment } from '@/utils/format'
import { buildWhatsAppShare, openWhatsApp } from '@/utils/whatsapp'
import { Badge } from '@/components/ui/Badge'
import { ProductGrid } from '@/components/product/ProductGrid'
import { Product3DSection } from '@/components/three/Product3DSection'
import { ReviewsSection } from '@/components/product/ReviewsSection'
import { Stars } from '@/components/ui/Stars'
import { cn } from '@/utils/cn'
import { isPlaceholderValue } from '@/utils/placeholder'

function SpecRow({ label, value }: { label: string; value?: string }) {
  if (!value || isPlaceholderValue(value)) return null
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-sm text-stone-mid dark:text-stone-soft">{label}</dt>
      <dd className="text-right text-sm font-medium text-noir dark:text-ivory">{value}</dd>
    </div>
  )
}

function SpecBlock({ title, items }: { title: string; items: string[] }) {
  if (!items || items.length === 0) return null
  return (
    <div className="py-3">
      <dt className="text-sm text-stone-mid dark:text-stone-soft">{title}</dt>
      <dd className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((n) => (
          <span
            key={n}
            className="rounded-full border hairline px-3 py-1 text-xs text-noir dark:text-ivory"
          >
            {n}
          </span>
        ))}
      </dd>
    </div>
  )
}

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>()
  /**
   * O produto vem do store hidratado pela API publica — NUNCA do mock
   * estatico (`@/data/products`). Ler do modulo era a causa de a pagina de
   * detalhe exibir o preco do bundle mesmo depois de o admin altera-lo:
   * o mock nao muda apos o build. Se o store ainda esta no fallback local
   * (banco sem seed / offline), o mesmo mock continua servindo de reserva
   * via `useAppStore.products`.
   */
  const { products: storeProducts, hydrateCatalog } = useAppStore()
  const product = useMemo(
    () => storeProducts.find((p) => p.slug === (slug ?? '')) ?? null,
    [storeProducts, slug],
  )

  useEffect(() => {
    void hydrateCatalog()
  }, [hydrateCatalog])
  const [activeImage, setActiveImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [zoom, setZoom] = useState(false)
  const [view3d, setView3d] = useState(false)
  const [sizeGuide, setSizeGuide] = useState(false)
  const [notifyEmail, setNotifyEmail] = useState('')
  const addItem = useCartStore((s) => s.addItem)
  const favorites = useFavoritesStore()
  const { averageFor } = useReviewsStore()
  const trackRecent = useRecentStore((s) => s.track)
  const showToast = useToastStore((s) => s.show)
  const reduce = useReducedMotion()
  const storeConfig = useAppStore((s) => s.storeConfig)

  useEffect(() => {
    setActiveImage(0)
    setQuantity(1)
    setZoom(false)
    if (product) trackRecent(product.id)
  }, [slug])

  useEffect(() => {
    if (!product) return
    document.title = `${product.name} — ${storeConfig.name || STORE.name}`
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', product.shortDescription)
    return () => {
      document.title = storeConfig.name || STORE.name
    }
  }, [product])

  const related = useMemo(
    () =>
      product
        ? storeProducts.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
        : [],
    [product, storeProducts],
  )

  if (!product) {
    return (
      <div className="container-lux flex min-h-[60vh] flex-col items-center justify-center pt-24 text-center lg:pt-40">
        <p className="font-display text-5xl text-gold">404</p>
        <h1 className="mt-4 font-display text-2xl text-noir dark:text-ivory">
          Produto não encontrado
        </h1>
        <p className="mt-2 text-sm text-stone-mid">O produto que você procura não existe ou foi removido.</p>
        <Link to="/catalogo" className="btn-gold mt-8">
          Voltar ao catálogo
        </Link>
      </div>
    )
  }

  const isFavorite = favorites.has(product.id)
  const { avg, count } = averageFor(product.id)

  const notifyMe = () => {
    const email = notifyEmail.trim()
    if (!email) {
      showToast('Digite seu e-mail para ser avisado.', 'error')
      return
    }
    try {
      const key = 'joias-notify-requests'
      const stored = localStorage.getItem(key)
      const list = stored ? (JSON.parse(stored) as Array<{ productId: string; email: string }>) : []
      list.push({ productId: product.id, email })
      localStorage.setItem(key, JSON.stringify(list))
    } catch {
      /* storage indisponível */
    }
    showToast(`Avisaremos ${email} quando o produto chegar.`)
    openWhatsApp(
      `Olá! Gostaria de ser avisado quando o produto voltar ao estoque:\n\nProduto: ${product.name}\nCódigo: ${product.sku}\nE-mail: ${email}`,
    )
  }

  const toggleFavorite = () => {
    favorites.toggle(product)
    showToast(isFavorite ? 'Removido dos favoritos' : 'Adicionado aos favoritos', 'info')
  }

  const share = async () => {
    const shareData = {
      title: product.name,
      text: buildWhatsAppShare(product),
      url: window.location.href,
    }
    if (navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch {
        /* cancelado */
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href)
      showToast('Link copiado para a área de transferência', 'info')
    } catch {
      showToast('Não foi possível compartilhar.', 'error')
    }
  }

  const buyNow = () => {
    addItem(product, quantity)
    openWhatsApp(
      `Olá! Gostaria de fazer um pedido:\n\nProduto: ${product.name}\nQuantidade: ${quantity}\nPreço: ${formatPrice(product.price * quantity)}\n\nTotal: ${formatPrice(product.price * quantity)}`,
    )
  }

  const details = product.details ?? {}

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <nav aria-label="Trilha de navegação" className="mb-8 text-xs text-stone-mid dark:text-stone-soft">
        <Link to="/" className="hover:text-gold">Início</Link>
        <span className="mx-2">/</span>
        <Link to={`/${product.category}`} className="capitalize hover:text-gold">
          {product.category.replace('-', ' ')}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-noir dark:text-ivory">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <motion.div
          initial={reduce ? false : { opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="lg:w-full lg:max-w-[380px] lg:justify-self-center"
        >
          <div className="mb-4 flex items-center justify-between">
            <div
              role="group"
              aria-label="Modo de visualização"
              className="flex items-center gap-1 rounded-full border hairline p-1"
            >
              <button
                type="button"
                onClick={() => setView3d(false)}
                aria-pressed={!view3d}
                className={cn(
                  'rounded-full px-4 py-1.5 text-xs font-medium transition-colors',
                  !view3d
                    ? 'bg-gold text-noir'
                    : 'text-stone-mid hover:text-gold dark:text-stone-soft',
                )}
              >
                Foto
              </button>
              <button
                type="button"
                onClick={() => setView3d(true)}
                aria-pressed={view3d}
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors',
                  view3d
                    ? 'bg-gold text-noir'
                    : 'text-stone-mid hover:text-gold dark:text-stone-soft',
                )}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                3D
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border hairline">
            <img
              src={product.images[activeImage] ?? product.thumbnail}
              alt={product.name}
              fetchPriority="high"
              className={cn(
                'aspect-[4/5] w-full object-contain transition-transform duration-500',
                zoom && !view3d && 'cursor-zoom-out scale-150',
              )}
              onClick={() => !view3d && setZoom((v) => !v)}
            />
            {view3d && <Product3DSection product={product} />}
            {!view3d && product.badge && (
              <div className="absolute top-4 left-4">
                <Badge badge={product.badge} />
              </div>
            )}
            <button
              type="button"
              onClick={() => setZoom((v) => !v)}
              className={cn(
                'absolute right-4 bottom-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-noir backdrop-blur transition-all hover:bg-gold hover:text-noir dark:bg-noir-3/85 dark:text-ivory',
                view3d && 'hidden',
              )}
              aria-label={zoom ? 'Sair do zoom' : 'Ampliar imagem'}
            >
              <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
            </button>
            {product.images.length > 1 && !view3d && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImage((activeImage - 1 + product.images.length) % product.images.length)
                  }
                  className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-noir backdrop-blur transition-all hover:bg-gold hover:text-noir dark:bg-noir-3/85 dark:text-ivory"
                  aria-label="Imagem anterior"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImage((activeImage + 1) % product.images.length)}
                  className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-noir backdrop-blur transition-all hover:bg-gold hover:text-noir dark:bg-noir-3/85 dark:text-ivory"
                  aria-label="Próxima imagem"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </>
            )}
          </div>

          {product.images.length > 1 && !view3d && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    'h-16 w-12 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-300',
                    i === activeImage ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-100',
                  )}
                  aria-label={`Ver imagem ${i + 1}`}
                >
                  <img src={img} alt="" className="h-full w-full object-contain" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6"
        >
          <div>
            <p className="text-[11px] font-medium tracking-[0.25em] text-gold uppercase">
              {product.category.replace('-', ' ')} · {product.subcategory}
            </p>
            <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-noir dark:text-ivory md:text-4xl">
              {product.name}
            </h1>
            <a
              href="#avaliacoes"
              className="mt-3 inline-flex items-center gap-2 transition-opacity hover:opacity-80"
            >
              <Stars value={avg || 0} />
              <span className="text-xs text-stone-mid">
                {count > 0
                  ? `${avg.toFixed(1)} · ${count} ${count === 1 ? 'avaliação' : 'avaliações'}`
                  : 'Sem avaliações ainda — seja o primeiro'}
              </span>
            </a>
          </div>

          <div className="flex items-baseline gap-4">
            <span className="text-3xl font-semibold text-gold">{formatPrice(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-lg text-stone-mid line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>
          <p className="text-sm text-stone-mid">
            ou {formatInstallment(product.price, storeConfig.installments || STORE.installments)} sem juros
          </p>

          <div
            className={cn(
              'inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium',
              product.stock > 0
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-red-500/10 text-red-600',
            )}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', product.stock > 0 ? 'bg-emerald-500' : 'bg-red-500')} />
            {product.stock > 0
              ? product.stock <= 3
                ? `Últimas ${product.stock} unidades`
                : 'Disponível em estoque'
              : 'Produto indisponível'}
          </div>

          <p className="text-sm text-stone-mid">
            Código do produto: <span className="font-medium text-noir dark:text-ivory">{product.sku}</span>
          </p>

          <div className="border-y hairline py-1 text-sm">
            <p className="py-3 leading-relaxed text-stone-mid dark:text-stone-soft">
              {product.description}
            </p>
          </div>

          {product.kit && (
            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-noir dark:text-ivory">
                <ShoppingBag className="h-4 w-4 text-gold" strokeWidth={1.75} />
                Kit promocional
              </h3>
              <ul className="mt-3 space-y-1.5 text-sm text-stone-mid dark:text-stone-soft">
                {product.kit.includes.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1 w-1 rounded-full bg-gold" /> {item}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                <span className="text-stone-mid line-through">
                  {formatPrice(product.kit.individualPrice)}
                </span>
                <span className="font-semibold text-gold">
                  Você economiza {formatPrice(product.kit.savings)}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border hairline px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:text-gold sm:h-9 sm:w-9"
                aria-label="Diminuir quantidade"
              >
                <Minus className="h-4 w-4" strokeWidth={2} />
              </button>
              <span className="w-9 text-center font-medium" aria-live="polite">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-full text-stone-mid transition-colors hover:text-gold sm:h-9 sm:w-9"
                aria-label="Aumentar quantidade"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                if (product.stock <= 0) {
                  showToast('Produto indisponível no momento.', 'error')
                  return
                }
                addItem(product, quantity)
                showToast(`${product.name} adicionado ao carrinho`)
              }}
              disabled={product.stock <= 0}
              className="btn-gold flex-1"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
              Adicionar ao carrinho
            </button>
            <button
              type="button"
              onClick={toggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              className="flex h-12 w-12 items-center justify-center rounded-full border hairline text-noir transition-all hover:border-gold hover:text-gold dark:text-ivory"
            >
              <Heart className={cn('h-5 w-5', isFavorite && 'fill-gold text-gold')} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={share}
              aria-label="Compartilhar produto"
              className="flex h-12 w-12 items-center justify-center rounded-full border hairline text-noir transition-all hover:border-gold hover:text-gold dark:text-ivory"
            >
              <Share2 className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSizeGuide(true)}
            className="flex items-center gap-1.5 text-xs font-medium text-gold transition-opacity hover:opacity-80"
          >
            <Ruler className="h-3.5 w-3.5" strokeWidth={1.75} />
            Guia de tamanhos
          </button>

          <button
            type="button"
            onClick={buyNow}
            disabled={product.stock <= 0}
            className="btn-outline w-full"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
            Comprar pelo WhatsApp
          </button>

          {product.stock <= 0 && (
            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-noir dark:text-ivory">
                <Bell className="h-4 w-4 text-gold" strokeWidth={1.75} />
                Avise-me quando chegar
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="email"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  placeholder="seu@email.com"
                  aria-label="Seu e-mail"
                  className="input-lux flex-1"
                />
                <button type="button" onClick={notifyMe} className="btn-gold shrink-0">
                  Avisar
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-3 min-[420px]:grid-cols-3">
            <div className="flex items-center gap-4 rounded-2xl border hairline p-4 text-left min-[420px]:block min-[420px]:text-center">
              <Truck className="h-5 w-5 shrink-0 text-gold sm:mx-auto sm:mt-0" strokeWidth={1.5} />
              <div>
                <p className="font-medium text-sm text-noir dark:text-ivory">Envio rápido</p>
                <p className="mt-0.5 text-[11px]">Para todo o Brasil</p>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-2xl border hairline p-4 text-left min-[420px]:block min-[420px]:text-center">
              <ShieldCheck className="h-5 w-5 shrink-0 text-gold sm:mx-auto" strokeWidth={1.5} />
              <div>
                <p className="font-medium text-sm text-noir dark:text-ivory">Compra segura</p>
                <p className="mt-0.5 text-[11px]">Proteção total</p>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-2xl border hairline p-4 text-left min-[420px]:block min-[420px]:text-center">
              <RotateCcw className="h-5 w-5 shrink-0 text-gold sm:mx-auto" strokeWidth={1.5} />
              <div>
                <p className="font-medium text-sm text-noir dark:text-ivory">Garantia</p>
                <p className="mt-0.5 text-[11px]">Pós-venda dedicado</p>
              </div>
            </div>
          </div>

          {(details.material ||
            details.plating ||
            details.goldKarat ||
            details.stones ||
            details.weight ||
            details.dimensions ||
            details.certification ||
            details.warranty ||
            details.care ||
            details.brand ||
            details.volume ||
            details.olfactoryFamily ||
            details.concentration ||
            details.gender) && (
            <dl id="especificacoes" className="scroll-mt-28 rounded-2xl border hairline bg-white/50 p-5 dark:bg-noir-2/50">
              <h3 className="text-[11px] font-semibold tracking-[0.22em] text-noir uppercase dark:text-ivory">
                Características
              </h3>
              <div className="mt-3 divide-y hairline">
                <SpecRow label="Material" value={details.material} />
                <SpecRow label="Ouro / quilates" value={details.goldKarat} />
                <SpecRow label="Banho" value={details.plating} />
                <SpecRow label="Peso" value={details.weight} />
                <SpecRow label="Medidas" value={details.dimensions} />
                <SpecRow label="Cor" value={details.color} />
                <SpecRow label="Tamanho" value={details.size} />
                <SpecRow label="Certificação" value={details.certification} />
                <SpecRow label="Garantia" value={details.warranty} />
                <SpecBlock title="Pedras" items={details.stones ?? []} />
                <SpecRow label="Marca" value={details.brand} />
                <SpecRow label="Volume" value={details.volume} />
                <SpecRow label="Família olfativa" value={details.olfactoryFamily} />
                <SpecRow label="Concentração" value={details.concentration} />
                <SpecRow label="Gênero" value={details.gender} />
                <SpecBlock title="Notas de saída" items={details.topNotes ?? []} />
                <SpecBlock title="Notas de coração" items={details.heartNotes ?? []} />
                <SpecBlock title="Notas de fundo" items={details.baseNotes ?? []} />
                <SpecRow label="Cuidados" value={details.care} />
              </div>
            </dl>
          )}
        </motion.div>
      </div>

      <ReviewsSection product={product} />

      {related.length > 0 && (
        <section className="mt-24" aria-labelledby="relacionados-title">
          <h2
            id="relacionados-title"
            className="mb-10 font-display text-2xl font-medium text-noir dark:text-ivory md:text-4xl"
          >
            Você também pode gostar
          </h2>
          <ProductGrid products={related} />
        </section>
      )}

      <AnimatePresence>
        {sizeGuide && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-noir/70 p-4 backdrop-blur-sm"
            onClick={() => setSizeGuide(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Guia de tamanhos de anéis"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md rounded-3xl border border-gold/20 bg-ivory p-6 shadow-2xl dark:bg-noir-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-xl font-medium text-noir dark:text-ivory">
                  <Ruler className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Guia de tamanhos
                </h3>
                <button
                  type="button"
                  onClick={() => setSizeGuide(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:text-gold"
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-stone-mid">
                Para descobrir seu aro, meça o contorno do dedo com uma fita métrica (cm) e encontre o aro correspondente abaixo.
              </p>
              <div className="mt-4 divide-y hairline overflow-hidden rounded-2xl border hairline">
                {[
                  ['12', '51,9 mm', 'Medida pequena'],
                  ['13', '52,9 mm', ''],
                  ['14', '54,0 mm', ''],
                  ['15', '55,0 mm', 'Medida média'],
                  ['16', '56,1 mm', ''],
                  ['17', '57,2 mm', ''],
                  ['18', '58,3 mm', 'Medida grande'],
                  ['19', '59,4 mm', ''],
                  ['20', '60,5 mm', ''],
                ].map(([aro, diam, note]) => (
                  <div key={aro} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="font-medium text-noir dark:text-ivory">Aro {aro}</span>
                    <span className="text-stone-mid">{diam}</span>
                    {note ? <span className="text-xs text-gold">{note}</span> : <span />}
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setSizeGuide(false)} className="btn-gold mt-5 w-full">
                Entendi
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t hairline bg-white/95 px-4 py-3 shadow-[0_-10px_30px_rgba(13,13,13,0.08)] backdrop-blur-xl lg:hidden [padding-bottom:calc(env(safe-area-inset-bottom)+0.75rem)] dark:bg-noir-2/95">
        <div className="flex items-center gap-3">
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] tracking-wider text-stone-mid uppercase">Preço</span>
            <span className="text-lg font-semibold text-gold">{formatPrice(product.price)}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (product.stock <= 0) {
                showToast('Produto indisponível no momento.', 'error')
                return
              }
              addItem(product, quantity)
              showToast(`${product.name} adicionado ao carrinho`)
            }}
            disabled={product.stock <= 0}
            className="btn-gold flex-1 min-w-[0]"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
            Adicionar ao carrinho
          </button>
          <button
            type="button"
            onClick={buyNow}
            disabled={product.stock <= 0}
            className="btn-outline px-3 sm:px-4"
            aria-label="Comprar pelo WhatsApp"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProductPage