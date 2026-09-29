import { motion } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { openWhatsAppContact } from '@/utils/whatsapp'

export function WhatsAppFloat() {
  return (
    <motion.button
      type="button"
      onClick={openWhatsAppContact}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.4, duration: 0.5, type: 'spring', stiffness: 260, damping: 20 }}
      className="fixed right-4 bottom-24 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_rgba(37,211,102,0.45)] transition-transform hover:scale-110 active:scale-95 lg:right-6 lg:bottom-6"
      aria-label="Falar com a loja no WhatsApp"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-30" aria-hidden="true" />
      <MessageCircle className="relative h-7 w-7" strokeWidth={1.75} />
    </motion.button>
  )
}