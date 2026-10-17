import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { QrCode, Copy, CheckCircle, MessageCircle, ArrowLeft, AlertCircle, ShoppingBag } from 'lucide-react'
import { useCartStore } from '@/stores/cart'
import { useAppStore } from '@/stores/app'
import { STORE } from '@/config/store'
import { formatPrice } from '@/utils/format'
import { openWhatsApp } from '@/utils/whatsapp'
import { usePageMeta } from '@/hooks/usePageMeta'

export function PaymentPage() {
  usePageMeta('Pagamento Pix', 'Finalize seu pedido pagando via Pix.')
  const reduce = useReducedMotion()
  const navigate = useNavigate()
  const { items, subtotal, clearCart, reconcileWithCatalog } = useCartStore()
  const storeConfig = useAppStore((s) => s.storeConfig)
  const products = useAppStore((s) => s.products)
  const hydrateCatalog = useAppStore((s) => s.hydrateCatalog)
  const [copied, setCopied] = useState(false)

  // Ultima revalidacao do cliente antes de fechar o pedido: os precos do
  // WhatsApp sao os do catalogo vigente, nao do snapshot persistido.
  useEffect(() => {
    void hydrateCatalog()
  }, [hydrateCatalog])

  useEffect(() => {
    reconcileWithCatalog(products)
  }, [products, reconcileWithCatalog])

  const total = subtotal()
  const qrCodeUrl = storeConfig.qrCodeUrl || STORE.qrCodeUrl

  if (items.length === 0) {
    return (
      <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20 min-h-[50vh] flex flex-col items-center justify-center gap-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border hairline text-gold">
          <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
        </span>
        <p className="font-display text-xl text-noir dark:text-ivory">Carrinho vazio</p>
        <p className="max-w-sm text-sm text-stone-mid">
          Adicione produtos antes de ir para o pagamento.
        </p>
        <Link to="/catalogo" className="btn-gold mt-4">
          Voltar ao catálogo
        </Link>
      </div>
    )
  }

  const handleCopyPix = async () => {
    if (!storeConfig.whatsapp) return
    try {
      await navigator.clipboard.writeText(storeConfig.whatsapp)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore
    }
  }

  const handleSendProof = () => {
    const lines: string[] = ['Olá! Fiz o pagamento via Pix.']
    lines.push(`\nTotal: ${formatPrice(total)}`)
    lines.push('\nProdutos:')
    items.forEach(({ product, quantity }) => {
      lines.push(`- ${product.name} (${quantity}x ${formatPrice(product.price)})`)
    })
    openWhatsApp(lines.join('\n'))
    clearCart()
    navigate('/')
  }

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8"
      >
        <p className="eyebrow">Pagamento</p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-noir dark:text-ivory md:text-4xl">
          Pague com Pix
        </h1>
        <p className="mt-2 text-sm text-stone-mid max-w-lg">
          Escaneie o QR Code abaixo para pagar. Depois envie o comprovante pelo WhatsApp para finalizar seu pedido.
        </p>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        {/* QR CODE + AÇÃO */}
        <motion.section
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="rounded-2xl border border-gold/15 bg-white/50 p-6 md:p-8 dark:bg-noir-2/50"
        >
          {qrCodeUrl ? (
            <div className="flex flex-col items-center gap-5">
              <div className="rounded-2xl border border-gold/20 bg-white p-6 shadow-lg">
                <img
                  src={qrCodeUrl}
                  alt="QR Code Pix para pagamento"
                  className="h-auto w-full max-w-sm object-contain"
                />
              </div>
              <div className="w-full space-y-1 text-center">
                <p className="text-sm font-semibold text-noir dark:text-ivory">
                  {storeConfig.name}
                </p>
                <p className="text-xs text-stone-mid">
                  Chave Pix: <span className="font-medium text-noir dark:text-ivory">{storeConfig.whatsapp}</span>
                </p>
              </div>
              <div className="w-full space-y-3 text-center">
                <p className="text-sm text-stone-mid">
                  Aponte a câmera ou abra seu app de banco para pagar
                </p>
                <button
                  type="button"
                  onClick={handleSendProof}
                  className="btn-gold w-full"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                  Enviar comprovante no WhatsApp
                </button>
                {storeConfig.whatsapp && (
                  <button
                    type="button"
                    onClick={handleCopyPix}
                    className="btn-outline w-full"
                  >
                    {copied ? (
                      <>
                        <CheckCircle className="h-4 w-4" strokeWidth={1.75} />
                        Número Pix copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" strokeWidth={1.75} />
                        Copiar número Pix
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-amber/20 bg-amber/5 p-8 text-center">
              <AlertCircle className="h-10 w-10 text-amber" strokeWidth={1.75} />
              <div>
                <p className="font-medium text-noir dark:text-ivory">
                  QR Code Pix ainda não configurado
                </p>
                <p className="mt-1 text-sm text-stone-mid">
                  O administrador precisa configurar a imagem do QR Code nas Configurações da loja.
                </p>
              </div>
            </div>
          )}
        </motion.section>

        {/* RESUMO + CONFIRMAÇÃO */}
        <motion.section
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="h-fit rounded-2xl border border-gold/15 bg-white/50 p-6 dark:bg-noir-2/50 lg:sticky lg:top-24"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-medium text-noir dark:text-ivory">
            <QrCode className="h-5 w-5 text-gold" strokeWidth={1.75} />
            Resumo do pedido
          </h2>

          <div className="mt-4 space-y-2.5">
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-3 rounded-xl border border-gold/10 p-3">
                <img
                  src={product.thumbnail}
                  alt={product.name}
                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-noir dark:text-ivory">
                    {product.name}
                  </p>
                  <p className="text-xs text-stone-mid dark:text-stone-soft">
                    {quantity}x {formatPrice(product.price)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-gold">
                  {formatPrice(product.price * quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-1.5 border-t border-gold/10 pt-4 text-sm">
            <div className="flex justify-between text-stone-mid dark:text-stone-soft">
              <span>Subtotal</span>
              <span>{formatPrice(total)}</span>
            </div>
            <div className="flex justify-between text-stone-mid dark:text-stone-soft">
              <span>Frete</span>
              <span>A combinar</span>
            </div>
            <div className="flex justify-between border-t hairline pt-2 font-semibold text-noir dark:text-ivory">
              <span>Total</span>
              <span className="text-gold">{formatPrice(total)}</span>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={handleSendProof}
              className="btn-gold w-full"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
              Já paguei? Enviar comprovante
            </button>
            <Link to="/carrinho" className="btn-outline w-full">
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              Voltar ao carrinho
            </Link>
          </div>
        </motion.section>
      </div>
    </div>
  )
}

export default PaymentPage
