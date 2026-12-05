import { Link } from 'react-router-dom'
import { Mail, MapPin, Clock, MessageCircle } from 'lucide-react'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { openWhatsAppContact } from '@/utils/whatsapp'

const FOOTER_LINKS = [
  { label: 'Sobre nós', to: '/sobre' },
  { label: 'Contato', to: '/contato' },
  { label: 'Catálogo', to: '/catalogo' },
  { label: 'Políticas', to: '/politica-de-privacidade' },
]

export function Footer() {
  const storeConfig = useAppStore((s) => s.storeConfig)
  const whatsappNumber = storeConfig.whatsapp || STORE.whatsapp

  return (
    <footer className="border-t border-gold/10 bg-white/50 dark:bg-noir-2/80 py-8">
      <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-2">
            {(storeConfig.logo || STORE.logo) && (
              <img
                src={storeConfig.logo || STORE.logo}
                alt={storeConfig.name || STORE.name}
                className="h-8 w-auto"
              />
            )}
            <div>
              <p className="font-display text-sm font-semibold text-noir dark:text-ivory">
                {storeConfig.name || STORE.name}
              </p>
              <p className="text-[9px] tracking-[0.3em] text-gold uppercase">
                Joias · Semi Joias · Perfumes
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex gap-6 text-xs text-stone-mid uppercase tracking-wider">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-stone-mid hover:text-gold dark:text-stone-soft dark:hover:text-ivory transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openWhatsAppContact(whatsappNumber)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/20 text-gold hover:bg-gold/10 transition-colors dark:border-gold/30 dark:text-gold-light"
              aria-label="Falar no WhatsApp"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] text-stone-mid/60 uppercase tracking-wider">
          © {new Date().getFullYear()} {storeConfig.name || STORE.name}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  )
}
