import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem, Product } from '@/types'

interface CartState {
  items: CartItem[]
  isOpen: boolean
  addItem: (product: Product, quantity?: number) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  setOpen: (open: boolean) => void
  subtotal: () => number
  total: () => number
  count: () => number
  /**
   * Revalida os snapshots do carrinho contra o catalogo vigente (API).
   *
   * O carrinho persiste o produto inteiro em localStorage — sem isto, um
   * preco alterado pelo admin continuaria valendo para o cliente que ja
   * tinha o item no carrinho, inclusive no checkout (que nao tem endpoint
   * de pedido server-side; a confirmacao acontece via WhatsApp com os
   * valores daqui). Chamado na entrada do carrinho e do pagamento.
   *
   * Produto que sumiu do catalogo NAO e removido automaticamente: o item
   * fica visivel com o ultimo preco conhecido e cabe ao cliente remover.
   * Remover calado perderia venda sem explicacao; cobrar preco de produto
   * que nao existe mais no catalogo e um limite do checkout atual (nao ha
   * criacao de pedido no servidor que trave a venda).
   */
  reconcileWithCatalog: (products: Product[]) => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      addItem: (product, quantity = 1) => {
        set((state) => {
          const existing = state.items.find((i) => i.product.id === product.id)
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.product.id === product.id
                  ? { ...i, quantity: Math.min(i.quantity + quantity, product.stock) }
                  : i,
              ),
              isOpen: true,
            }
          }
          return {
            items: [...state.items, { product, quantity: Math.min(quantity, product.stock) }],
            isOpen: true,
          }
        })
      },
      removeItem: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.product.id !== productId) })),
      updateQuantity: (productId, quantity) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              i.product.id === productId
                ? { ...i, quantity: Math.max(0, Math.min(quantity, i.product.stock)) }
                : i,
            )
            .filter((i) => i.quantity > 0),
        })),
      clearCart: () => set({ items: [] }),
      setOpen: (open) => set({ isOpen: open }),
      reconcileWithCatalog: (products) =>
        set((state) => {
          if (products.length === 0 || state.items.length === 0) return state
          const byId = new Map(products.map((p) => [p.id, p]))
          let changed = false
          const items = state.items.map((item) => {
            const current = byId.get(item.product.id)
            if (
              !current ||
              (current.price === item.product.price &&
                current.stock === item.product.stock &&
                current.name === item.product.name &&
                current.slug === item.product.slug &&
                current.thumbnail === item.product.thumbnail)
            ) {
              return item
            }
            changed = true
            // Quantidade NAO e tocada aqui: zerar/ajustar em silencio
            // removeria o item sem o cliente perceber. A disponibilidade
            // aparece na UI (badge de estoque) e o checkout segue via
            // WhatsApp, onde a loja confirma antes de cobrar.
            return { ...item, product: current }
          })
          return changed ? { items } : state
        }),
      subtotal: () => get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
      total: () => get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
      count: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'joias-cart' },
  ),
)