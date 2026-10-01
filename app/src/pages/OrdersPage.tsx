// @ts-nocheck
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Package, Truck, Clock, CheckCircle, AlertCircle, X,
  Eye, MapPin, RotateCcw, CreditCard,
  ChevronDown, ChevronUp, Download, MessageSquare
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'

type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

interface Order {
  id: string
  items: Array<{ productId: string; name: string; price: number; quantity: number; thumbnail: string }>
  subtotal: number
  discount: number
  shipping: number
  total: number
  status: OrderStatus
  paymentMethod: string
  createdAt: string
  updatedAt: string
  shippingAddress: string
  trackingCode?: string
  notes?: string
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  processing: 'Preparando',
  shipped: 'Enviado',
  delivered: 'Entregue',
  cancelled: 'Cancelado'
}

const STATUS_COLORS: Record<OrderStatus, 'success' | 'info' | 'warning' | 'error' | 'default' | 'gold'> = {
  pending: 'warning',
  confirmed: 'info',
  processing: 'gold',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'error'
}

const MOCK_ORDERS: Order[] = [
  {
    id: 'ORD-2024-001',
    items: [
      { productId: 'p001', name: 'Anel Solitário Ouro 18K', price: 2890, quantity: 1, thumbnail: '' },
      { productId: 'p003', name: 'Colar Coração com Zircônias', price: 149.9, quantity: 1, thumbnail: '' }
    ],
    subtotal: 3039.9,
    discount: 450,
    shipping: 0,
    total: 2589.9,
    status: 'delivered',
    paymentMethod: 'PIX',
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-18T14:20:00Z',
    shippingAddress: 'Rua das Flores, 123 - Centro, São Paulo/SP - 01000-000',
    trackingCode: 'BR123456789BR'
  },
  {
    id: 'ORD-2024-002',
    items: [
      { productId: 'p006', name: 'Perfume Feminino Floral 100ml', price: 249.9, quantity: 2, thumbnail: '' }
    ],
    subtotal: 499.8,
    discount: 0,
    shipping: 19.9,
    total: 519.7,
    status: 'shipped',
    paymentMethod: 'Cartão de Crédito (3x)',
    createdAt: '2024-01-20T15:45:00Z',
    updatedAt: '2024-01-22T09:10:00Z',
    shippingAddress: 'Av. Paulista, 1000 - Bela Vista, São Paulo/SP - 01310-100',
    trackingCode: 'BR987654321BR'
  },
  {
    id: 'ORD-2024-003',
    items: [
      { productId: 'p009', name: 'Kit Presente: Colar + Brinco', price: 329.9, quantity: 1, thumbnail: '' }
    ],
    subtotal: 329.9,
    discount: 70,
    shipping: 0,
    total: 259.9,
    status: 'processing',
    paymentMethod: 'Boleto',
    createdAt: '2024-01-25T11:00:00Z',
    updatedAt: '2024-01-25T11:00:00Z',
    shippingAddress: 'Rua Augusta, 500 - Consolação, São Paulo/SP - 01305-000'
  }
]

export function OrdersPage() {
  const { auth } = useAppStore()
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const orders = useMemo(() => {
    let result = [...MOCK_ORDERS]
    if (statusFilter !== 'all') {
      result = result.filter(o => o.status === statusFilter)
    }
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [statusFilter])

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const openDetails = (order: Order) => setSelectedOrder(order)
  const closeDetails = () => setSelectedOrder(null)

  const rebuy = (order: Order) => {
    // Add items to cart logic would go here
    showToast('success', 'Produtos adicionados ao carrinho')
  }

  const statusFlow: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

  const getStatusProgress = (status: OrderStatus) => {
    const index = statusFlow.indexOf(status)
    if (index === -1) return 0
    return ((index + 1) / statusFlow.length) * 100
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
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Meus Pedidos</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Acompanhe o status dos seus pedidos</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap gap-2 mb-6"
      >
        <Button variant={statusFilter === 'all' ? 'default' : 'outline'} onClick={() => setStatusFilter('all')}>Todos</Button>
        <Button variant={statusFilter === 'pending' ? 'default' : 'outline'} onClick={() => setStatusFilter('pending')}>
          <Clock className="h-4 w-4" strokeWidth={1.75} /> Pendente
        </Button>
        <Button variant={statusFilter === 'confirmed' ? 'default' : 'outline'} onClick={() => setStatusFilter('confirmed')}>
          <CheckCircle className="h-4 w-4" strokeWidth={1.75} /> Confirmado
        </Button>
        <Button variant={statusFilter === 'processing' ? 'default' : 'outline'} onClick={() => setStatusFilter('processing')}>
          <Package className="h-4 w-4" strokeWidth={1.75} /> Preparando
        </Button>
        <Button variant={statusFilter === 'shipped' ? 'default' : 'outline'} onClick={() => setStatusFilter('shipped')}>
          <Truck className="h-4 w-4" strokeWidth={1.75} /> Enviado
        </Button>
        <Button variant={statusFilter === 'delivered' ? 'default' : 'outline'} onClick={() => setStatusFilter('delivered')}>
          <CheckCircle className="h-4 w-4" strokeWidth={1.75} /> Entregue
        </Button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {orders.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-gold/20 p-12 text-center">
            <Package className="mx-auto mb-4 h-16 w-16 text-stone-mid/40" strokeWidth={1.25} />
            <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory mb-2">
              {statusFilter === 'all' ? 'Nenhum pedido encontrado' : `Nenhum pedido com status "${STATUS_LABELS[statusFilter]}"`}
            </h3>
            <p className="text-sm text-stone-mid dark:text-stone-soft mb-4">
              {statusFilter === 'all' ? 'Suas compras aparecerão aqui' : 'Tente outro filtro ou aguarde atualizações'}
            </p>
            <a href="/catalogo" className="inline-flex items-center gap-2 text-gold hover:underline font-medium">
              <Package className="h-4 w-4" strokeWidth={1.75} /> Continuar comprando
            </a>
          </div>
        ) : (
          orders.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="rounded-2xl border border-gold/15 bg-white/50 overflow-hidden dark:border-gold/20 dark:bg-noir-2/50"
            >
              <div className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-gold/10 flex items-center justify-center">
                      <Package className="h-5 w-5 text-gold" strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="font-medium text-noir dark:text-ivory">{order.id}</p>
                      <p className="text-sm text-stone-mid dark:text-stone-soft">{new Date(order.createdAt).toLocaleString('pt-BR')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={STATUS_COLORS[order.status]} size="lg">{STATUS_LABELS[order.status]}</Badge>
                    <Button variant="outline" size="sm" onClick={() => openDetails(order)}>
                      <Eye className="h-4 w-4" strokeWidth={1.75} /> Detalhes
                    </Button>
                    {order.status !== 'cancelled' && order.status !== 'delivered' && (
                      <Button variant="ghost" size="sm" onClick={() => rebuy(order)}>
                        <RotateCcw className="h-4 w-4" strokeWidth={1.75} /> Comprar novamente
                      </Button>
                    )}
                  </div>
                </div>

                <div className="border-t border-gold/10 pt-4">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2">
                      <p className="text-sm font-medium text-noir dark:text-ivory mb-2">{order.items.length} item(ns)</p>
                      <div className="flex flex-wrap gap-2">
                        {order.items.map((item, i) => (
                          <span key={i} className="text-sm text-stone-mid dark:text-stone-soft">{item.name} x{item.quantity}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-stone-mid dark:text-stone-soft">Pagamento</p>
                      <p className="font-medium text-noir dark:text-ivory">{order.paymentMethod}</p>
                    </div>
                    <div>
                      <p className="text-sm text-stone-mid dark:text-stone-soft">Total</p>
                      <p className="font-display text-lg font-semibold text-noir dark:text-ivory">{formatPrice(order.total)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </motion.div>

      <AnimatePresence>
        {selectedOrder && (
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
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">Detalhes do Pedido</h3>
                <button onClick={closeDetails} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <div className="p-5 space-y-6">
                {/* HEADER */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="font-display text-xl font-semibold text-noir dark:text-ivory">{selectedOrder.id}</p>
                    <p className="text-sm text-stone-mid dark:text-stone-soft">Feito em {new Date(selectedOrder.createdAt).toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={STATUS_COLORS[selectedOrder.status]} size="lg">{STATUS_LABELS[selectedOrder.status]}</Badge>
                    <div className="h-8 w-px bg-gold/20" />
                    <Button variant="outline" size="sm" onClick={() => rebuy(selectedOrder)}>
                      <RotateCcw className="h-4 w-4" strokeWidth={1.75} /> Comprar novamente
                    </Button>
                  </div>
                </div>

                {/* TIMELINE */}
                <div className="rounded-xl border border-gold/15 bg-gold/5 p-4">
                  <h4 className="font-medium text-noir dark:text-ivory mb-4">Rastreamento do Pedido</h4>
                  <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-px bg-gold/20" />
                    {statusFlow.map((status, i) => {
                      const isActive = statusFlow.indexOf(selectedOrder.status) >= i
                      const isCurrent = status === selectedOrder.status
                      return (
                        <div key={status} className="relative flex items-start gap-3 mb-4 last:mb-0">
                          <div className={cn(
                            'relative flex h-10 w-10 items-center justify-center rounded-full flex-shrink-0 z-10',
                            isActive ? 'bg-gold text-white' : 'bg-white border-2 border-gold/20 text-gold/40'
                          )}>
                            {isActive ? (
                              <CheckCircle className="h-5 w-5" strokeWidth={2.5} />
                            ) : (
                              <div className="h-2 w-2 rounded-full bg-gold/40" />
                            )}
                          </div>
                          <div className="pt-1">
                            <p className={cn('font-medium', isActive ? 'text-noir' : 'text-stone-mid')}>{STATUS_LABELS[status]}</p>
                            {status === 'shipped' && selectedOrder.trackingCode && (
                              <p className="text-sm text-stone-mid dark:text-stone-soft font-mono">{selectedOrder.trackingCode}</p>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* ITEMS */}
                <div>
                  <h4 className="font-medium text-noir dark:text-ivory mb-3">Itens do Pedido</h4>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item, i) => (
                      <div key={i} className="flex items-center gap-4 p-3 rounded-xl border border-gold/10">
                        <div className="h-14 w-14 rounded-lg overflow-hidden bg-gold/5 flex-shrink-0">
                          {item.thumbnail ? <img src={item.thumbnail} alt={item.name} className="h-full w-full object-cover" /> : <Package className="h-7 w-7 text-gold/40 mx-auto mt-2" strokeWidth={1.5} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-noir dark:text-ivory truncate">{item.name}</p>
                          <p className="text-sm text-stone-mid dark:text-stone-soft">Qtd: {item.quantity} × {formatPrice(item.price)}</p>
                        </div>
                        <p className="font-medium text-noir dark:text-ivory">{formatPrice(item.price * item.quantity)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SUMMARY */}
                <div className="rounded-xl border border-gold/15 bg-white/50 p-4 dark:border-gold/20 dark:bg-noir-2/50">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm"><span className="text-stone-mid">Subtotal</span><span className="text-noir dark:text-ivory">{formatPrice(selectedOrder.subtotal)}</span></div>
                    {selectedOrder.discount > 0 && <div className="flex justify-between text-sm text-green"><span>Desconto</span><span>-{formatPrice(selectedOrder.discount)}</span></div>}
                    <div className="flex justify-between text-sm"><span className="text-stone-mid">Frete</span><span className="text-noir dark:text-ivory">{selectedOrder.shipping === 0 ? 'Grátis' : formatPrice(selectedOrder.shipping)}</span></div>
                    <div className="border-t border-gold/10 pt-2 flex justify-between"><span className="font-semibold text-noir dark:text-ivory">Total</span><span className="font-display text-lg font-semibold text-noir dark:text-ivory">{formatPrice(selectedOrder.total)}</span></div>
                  </div>
                </div>

                {/* ADDRESS & PAYMENT */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-gold/15 bg-white/50 p-4 dark:border-gold/20 dark:bg-noir-2/50">
                    <h4 className="flex items-center gap-2 font-medium text-noir dark:text-ivory mb-3">
                      <MapPin className="h-5 w-5 text-gold" strokeWidth={1.75} />
                      Endereço de Entrega
                    </h4>
                    <p className="text-sm text-stone-mid dark:text-stone-soft whitespace-pre-line">{selectedOrder.shippingAddress}</p>
                  </div>
                  <div className="rounded-xl border border-gold/15 bg-white/50 p-4 dark:border-gold/20 dark:bg-noir-2/50">
                    <h4 className="flex items-center gap-2 font-medium text-noir dark:text-ivory mb-3">
                      <CreditCard className="h-5 w-5 text-gold" strokeWidth={1.75} />
                      Pagamento
                    </h4>
                    <p className="text-sm text-stone-mid dark:text-stone-soft">{selectedOrder.paymentMethod}</p>
                    <p className="text-[11px] text-stone-mid dark:text-stone-soft mt-2">Última atualização: {new Date(selectedOrder.updatedAt).toLocaleString('pt-BR')}</p>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div className="rounded-xl border border-gold/15 bg-white/50 p-4 dark:border-gold/20 dark:bg-noir-2/50">
                    <h4 className="font-medium text-noir dark:text-ivory mb-2">Observações</h4>
                    <p className="text-sm text-stone-mid dark:text-stone-soft">{selectedOrder.notes}</p>
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-gold/10">
                  <Button variant="outline" className="flex-1" onClick={closeDetails}>
                    <X className="h-4 w-4" strokeWidth={1.75} /> Fechar
                  </Button>
                  <Button onClick={() => { closeDetails(); window.open(`https://www.correios.com.br/rastreamento/${selectedOrder.trackingCode}`, '_blank') }} disabled={!selectedOrder.trackingCode}>
                    <Truck className="h-4 w-4" strokeWidth={1.75} /> Rastrear nos Correios
                  </Button>
                  <Button variant="outline" onClick={() => { closeDetails(); window.open(`https://wa.me/${auth.user?.email}?text=Olá, tenho dúvidas sobre o pedido ${selectedOrder.id}`, '_blank') }}>
                    <MessageSquare className="h-4 w-4" strokeWidth={1.75} /> Falar com suporte
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

