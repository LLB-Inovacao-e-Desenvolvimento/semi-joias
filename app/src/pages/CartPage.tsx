import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Minus, Plus, ShoppingBag, Trash2, QrCode } from 'lucide-react'
import { useCartStore } from '@/stores/cart'
import { useAppStore } from '@/stores/app'
import { STORE } from '@/config/store'
import { formatPrice, formatInstallment } from '@/utils/format'
import { srcSetFor } from '@/data/images'
import { usePageMeta } from '@/hooks/usePageMeta'

export function CartPage() {
  usePageMeta('Carrinho de compras', 'Revise seus produtos antes de finalizar o pedido.')
  const navigate = useNavigate()
  const { items, updateQuantity, removeItem, subtotal, reconcileWithCatalog } = useCartStore()
  const products = useAppStore((s) => s.products)
  const hydrateCatalog = useAppStore((s) => s.hydrateCatalog)
  const [customerName, setCustomerName] = useState('')
  const reduce = useReducedMotion()
  const storeConfig = useAppStore((s) => s.storeConfig)
  const total = subtotal()

  // Revalida os precos do carrinho contra o catalogo vigente. Sem isto, um
  // snapshot antigo de localStorage cobraria o preco desatualizado.
  useEffect(() => {
    void hydrateCatalog()
  }, [hydrateCatalog])

  useEffect(() => {
    reconcileWithCatalog(products)
  }, [products, reconcileWithCatalog])

  const checkout = () => {
    if (items.length === 0) return
    navigate('/pagamento')
  }

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10"
      >
        <p className="eyebrow">Revisão do pedido</p>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
          Seu carrinho
        </h1>
      </motion.div>

      {items.length === 0 ? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border hairline text-gold">
            <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
          </span>
          <p className="font-display text-xl text-noir dark:text-ivory">Seu carrinho está vazio</p>
          <p className="max-w-sm text-sm text-stone-mid">
            Adicione peças exclusivas do catálogo para montar seu pedido.
          </p>
          <Link to="/catalogo" className="btn-gold mt-4">
            Explorar catálogo
          </Link>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            {items.map(({ product, quantity }) => (
              <motion.div
                key={product.id}
                layout
                className="flex gap-5 rounded-2xl border hairline bg-white/50 p-4 dark:bg-noir-2/50"
              >
                <Link to={`/produto/${product.slug}`}>
                  <img
                    src={product.thumbnail}
                    alt={product.name}
                    srcSet={srcSetFor(product.thumbnail)}
                    sizes="112px"
                    className="h-20 w-20 rounded-xl object-cover md:h-24 md:w-24"
                    loading="lazy"
                  />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/produto/${product.slug}`}
                        className="font-display text-lg font-medium text-noir hover:text-gold dark:text-ivory"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-xs tracking-wider text-stone-mid uppercase">{product.sku}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(product.id)}
                      className="text-stone-mid transition-colors hover:text-red-500"
                      aria-label={`Remover ${product.name}`}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    <div className="flex items-center gap-2 rounded-full border hairline px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-stone-mid hover:text-gold"
                        aria-label="Diminuir quantidade"
                      >
                        <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                      <span className="w-6 text-center text-sm font-medium">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-stone-mid hover:text-gold"
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>
                    <span className="font-semibold text-gold">
                      {formatPrice(product.price * quantity)}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border hairline bg-white/50 p-6 dark:bg-noir-2/50 lg:sticky lg:top-28">
            <h2 className="font-display text-xl font-medium text-noir dark:text-ivory">
              Resumo do pedido
            </h2>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Seu nome (para o pedido)"
              className="input-lux mt-5"
              aria-label="Seu nome"
            />
            <div className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between text-stone-mid dark:text-stone-soft">
                <span>Subtotal</span>
                <span>{formatPrice(total)}</span>
              </div>
              <div className="flex justify-between text-stone-mid dark:text-stone-soft">
                <span>Desconto</span>
                <span>—</span>
              </div>
              <div className="flex justify-between text-stone-mid dark:text-stone-soft">
                <span>Frete</span>
                <span>Calculado no WhatsApp</span>
              </div>
              <div className="flex justify-between border-t hairline pt-3 text-base font-semibold text-noir dark:text-ivory">
                <span>Total</span>
                <span className="text-gold">{formatPrice(total)}</span>
              </div>
              <p className="text-xs text-stone-mid">ou {formatInstallment(total, storeConfig.installments || STORE.installments)}</p>
            </div>

            <button type="button" onClick={checkout} className="btn-gold mt-6 w-full">
              <QrCode className="h-4 w-4" strokeWidth={1.75} />
              Pagar com Pix
            </button>
            <Link to="/catalogo" className="btn-outline mt-2 w-full">
              Continuar comprando
            </Link>
          </aside>
        </div>
      )}
    </div>
  )
}

export default CartPage