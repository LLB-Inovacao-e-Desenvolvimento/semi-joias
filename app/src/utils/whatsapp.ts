import { WHATSAPP_NUMBER } from '@/config/store'
import type { CartItem, Product } from '@/types'
import { formatPrice } from './format'

// Número estático usado apenas como fallback quando não houver número
// informado pelo caller (ex.: storeConfig do Zustand, vindo do servidor).
export const FALLBACK_WHATSAPP_NUMBER = WHATSAPP_NUMBER

export function buildWhatsAppOrder(items: CartItem[], customerName = ''): string {
  const lines: string[] = ['Olá! Gostaria de fazer um pedido:']

  if (customerName) lines.push(`\nNome: ${customerName}`)

  items.forEach((item) => {
    lines.push(
      `\nProduto: ${item.product.name}`,
      `Código: ${item.product.sku}`,
      `Quantidade: ${item.quantity}`,
      `Preço: ${formatPrice(item.product.price * item.quantity)}`,
    )
  })

  const total = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0)
  lines.push(`\nTotal: ${formatPrice(total)}`)

  return lines.join('\n')
}

export function buildWhatsAppShare(product: Product): string {
  return [
    'Olá! Vi esse produto no catálogo e achei que você iria gostar:',
    `\n${product.name}`,
    `Preço: ${formatPrice(product.price)}`,
    `\nCódigo: ${product.sku}`,
  ].join('\n')
}

export function openWhatsApp(message: string, phoneNumber?: string): void {
  const number = phoneNumber || FALLBACK_WHATSAPP_NUMBER
  const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function openWhatsAppContact(phoneNumber?: string): void {
  const message = 'Olá! Gostaria de saber mais sobre a loja.'
  openWhatsApp(message, phoneNumber)
}