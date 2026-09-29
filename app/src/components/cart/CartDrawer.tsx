import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCartStore } from '@/stores/cart'
import { useToastStore } from '@/stores/toast'
import { STORE } from '@/config/store'
import { formatPrice, formatInstallment } from '@/utils/format'
import { productThumbSrcSet } from '@/data/images'
import { buildWhatsAppOrder, openWhatsApp } from '@/utils/whatsapp'

export function CartDrawer() {
  const { items, isOpen, setOpen, updateQuantity, removeItem, subtotal, count } = useCartStore()
  const showToast = useToastStore((s) => s.show)
  const [customerName, setCustomerName] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    if (isOpen) {
      window.addEventListener('keydown', onKey)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [isOpen, setOpen])

  const total = subtotal()

  const checkout = () => {
    if (items.length === 0) return
    openWhatsApp(buildWhatsAppOrder(items, customerName))
    setOpen(false)
    showToast('Abrimos o WhatsApp para você confirmar o pedido.')
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-noir/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Carrinho de compras"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ivory shadow-2xl dark:bg-noir-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b hairline px-6 py-5">
              <h2 className="flex items-center gap-2 font-display text-xl font-medium text-noir dark:text-ivory">
                <ShoppingBag className="h-5 w-5 text-gold" strokeWidth={1.75} />
                Sua sacola
                <span className="text-sm text-stone-mid">({count()})</span>
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-stone-mid transition-colors hover:bg-gold/10 hover:text-gold lg:h-9 lg:w-9"
                aria-label="Fechar carrinho"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border hairline text-gold">
                  <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
                </span>
                <p className="font-display text-lg text-noir dark:text-ivory">Sua sacola está vazia</p>
                <p className="text-sm text-stone-mid">Descubra peças exclusivas no catálogo.</p>
                <Link to="/catalogo" onClick={() => setOpen(false)} className="btn-gold mt-2">
                  Explorar catálogo
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  <AnimatePresence initial={false}>
                    {items.map(({ product, quantity }) => (
                      <motion.div
                        key={product.id}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 40 }}
                        className="flex gap-4 rounded-2xl border hairline bg-white/60 p-3 dark:bg-noir-3/60"
                      >
                        <img
                          src={product.thumbnail}
                          alt={product.name}
                          srcSet={productThumbSrcSet(product.slug)}
                          sizes="64px"
                          className="h-16 w-12 shrink-0 rounded-xl object-cover"
                          loading="lazy"
                        />
                        <div className="flex flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium text-noir dark:text-ivory">{product.name}</p>
                              <p className="text-[10px] tracking-wider text-stone-mid uppercase">{product.sku}</p>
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
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center gap-2 rounded-full border hairline px-2 py-1.5">
                              <button
                                type="button"
                                onClick={() => updateQuantity(product.id, quantity - 1)}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:text-gold lg:h-7 lg:w-7"
                                aria-label="Diminuir quantidade"
                              >
                                <Minus className="h-4 w-4" strokeWidth={2} />
                              </button>
                              <span className="w-6 text-center text-sm font-medium">{quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(product.id, quantity + 1)}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:text-gold lg:h-7 lg:w-7"
                                aria-label="Aumentar quantidade"
                              >
                                <Plus className="h-4 w-4" strokeWidth={2} />
                              </button>
                            </div>
                            <span className="text-sm font-semibold text-gold">
                              {formatPrice(product.price * quantity)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                <div className="border-t hairline px-6 py-5 [padding-bottom:calc(env(safe-area-inset-bottom)+1.25rem)]">
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Seu nome (para o pedido)"
                    className="input-lux mb-4"
                    aria-label="Seu nome"
                  />
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-stone-mid dark:text-stone-soft">
                      <span>Subtotal</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                    <div className="flex justify-between text-stone-mid dark:text-stone-soft">
                      <span>Frete</span>
                      <span>Calculado no WhatsApp</span>
                    </div>
                    <div className="flex justify-between border-t hairline pt-2 text-base font-semibold text-noir dark:text-ivory">
                      <span>Total</span>
                      <span className="text-gold">{formatPrice(total)}</span>
                    </div>
                    <p className="text-xs text-stone-mid">
                      ou {formatInstallment(total, STORE.installments)}
                    </p>
                  </div>

                  <button type="button" onClick={checkout} className="btn-gold mt-4 w-full">
                    <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                    Finalizar pelo WhatsApp
                  </button>
                  <Link
                    to="/carrinho"
                    onClick={() => setOpen(false)}
                    className="btn-outline mt-2 w-full"
                  >
                    Ver sacola completa
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}