import { MessageCircle } from 'lucide-react'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { openWhatsAppContact } from '@/utils/whatsapp'

export function WhatsAppFloat() {
  const storeConfig = useAppStore((s) => s.storeConfig)
  const whatsappNumber = storeConfig.whatsapp || STORE.whatsapp

  return (
    <button
      type="button"
      onClick={() => openWhatsAppContact(whatsappNumber)}
      className="fixed right-4 bottom-20 z-[40] flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg hover:scale-105 active:scale-95 transition-transform lg:right-6 lg:bottom-6"
      aria-label="Falar com a loja no WhatsApp"
    >
      <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
    </button>
  )
}
