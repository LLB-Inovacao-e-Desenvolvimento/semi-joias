import type { StoreConfig } from '@/types'

export const STORE: StoreConfig = {
  name: '[NOME DA LOJA]',
  slogan: 'Elegância que acompanha você.',
  description:
    'Uma curadoria premium de joias, semi joias e perfumes para quem valoriza sofisticação em cada detalhe.',
  logo: '/logo.jpeg',
  whatsapp: '14997252286',
  instagram: '[INSTAGRAM DA LOJA]',
  facebook: '[FACEBOOK DA LOJA]',
  tiktok: '[TIKTOK DA LOJA]',
  email: '[EMAIL]',
  address: '[ENDEREÇO]',
  hours: '[HORÁRIO DE ATENDIMENTO]',
  currency: 'BRL',
  installments: 3,
  promoBanner: 'Frete grátis em compras acima de R$ 199 · Parcele em até 3x · Embalagem especial para presente',
  lowStockThreshold: 5,
  qrCodeUrl: '/pix-qr.jpg'
}

export const WHATSAPP_NUMBER = STORE.whatsapp.replace(/\D/g, '')
export const HAS_WHATSAPP = WHATSAPP_NUMBER.length >= 10