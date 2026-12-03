import { Link } from 'react-router-dom'
import { Camera, Mail, MapPin, Clock, MessageCircle, Music2, ThumbsUp } from 'lucide-react'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { openWhatsAppContact } from '@/utils/whatsapp'

const FOOTER_LOJA = [
  { label: 'Sobre nós', to: '/sobre' },
  { label: 'Contato', to: '/contato' },
  { label: 'Catálogo', to: '/catalogo' },
  { label: 'Novidades', to: '/novidades' },
]

const FOOTER_CATEGORIAS = [
  { label: 'Joias', to: '/joias' },
  { label: 'Semi Joias', to: '/semi-joias' },
  { label: 'Perfumes', to: '/perfumes' },
  { label: 'Ofertas', to: '/ofertas' },
]

const FOOTER_POLITICAS = [
  { label: 'Privacidade', to: '/politica-de-privacidade' },
  { label: 'Termos', to: '/termos' },
  { label: 'Trocas e garantia', to: '/trocas-e-garantia' },
  { label: 'Meus favoritos', to: '/favoritos' },
]

export function Footer() {
  const storeConfig = useAppStore((s) => s.storeConfig)
  const whatsappNumber = storeConfig.whatsapp || STORE.whatsapp

  return (
    <footer className="border-t hairline bg-ivory-2/50 dark:bg-noir-2 pb-24 lg:pb-0">
      <div className="container-lux py-14 md:py-20">
        <div className="grid gap-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3">
              {storeConfig.logo || STORE.logo && (
                <img
                  src={storeConfig.logo || STORE.logo}
                  alt={storeConfig.name || STORE.name}
                  className="h-10 w-auto"
                />
              )}
              <div>
                <p className="font-display text-lg font-semibold text-noir dark:text-ivory">{storeConfig.name || STORE.name}</p>
                <p className="text-[10px] tracking-[0.3em] text-gold uppercase">Joias · Semi Joias · Perfumes</p>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-mid dark:text-stone-soft">
              {storeConfig.description || STORE.description}
            </p>
            <div className="mt-6 space-y-2 text-sm text-stone-mid dark:text-stone-soft">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-gold" strokeWidth={1.75} />
                {storeConfig.address || STORE.address}
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-gold" strokeWidth={1.75} />
                {storeConfig.hours || STORE.hours}
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-gold" strokeWidth={1.75} />
                {storeConfig.email || STORE.email}
              </p>
            </div>
            <div className="mt-6 flex items-center gap-3">
              {[
                { icon: Camera, label: 'Instagram', href: storeConfig.instagram || STORE.instagram },
                { icon: ThumbsUp, label: 'Facebook', href: storeConfig.facebook || STORE.facebook },
                { icon: Music2, label: 'TikTok', href: storeConfig.tiktok || STORE.tiktok },
                { icon: MessageCircle, label: 'WhatsApp', href: undefined },
              ].map(({ icon: Icon, label, href }) =>
                href ? (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border hairline text-stone-mid transition-all duration-300 hover:border-gold hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 dark:text-stone-soft"
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </a>
                ) : (
                  <button
                    key={label}
                    type="button"
                    onClick={() => openWhatsAppContact(whatsappNumber)}
                    aria-label={label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border hairline text-stone-mid transition-all duration-300 hover:border-gold hover:bg-gold/10 hover:text-gold lg:h-10 lg:w-10 dark:text-stone-soft"
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </button>
                ),
              )}
            </div>
          </div>

          <nav aria-label="Loja">
            <h3 className="text-[11px] font-semibold tracking-[0.25em] text-noir uppercase dark:text-ivory">Loja</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LOJA.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-stone-mid transition-colors hover:text-gold dark:text-stone-soft"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Categorias">
            <h3 className="text-[11px] font-semibold tracking-[0.25em] text-noir uppercase dark:text-ivory">Categorias</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_CATEGORIAS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-stone-mid transition-colors hover:text-gold dark:text-stone-soft"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Políticas">
            <h3 className="text-[11px] font-semibold tracking-[0.25em] text-noir uppercase dark:text-ivory">Políticas</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_POLITICAS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-stone-mid transition-colors hover:text-gold dark:text-stone-soft"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t hairline pt-8 sm:flex-row">
          <p className="text-xs text-stone-mid dark:text-stone-soft">
            © {new Date().getFullYear()} {storeConfig.name || STORE.name}. Todos os direitos reservados.
          </p>
          <p className="text-[10px] tracking-[0.25em] text-stone-mid uppercase dark:text-stone-soft">
            Feito com elegância
          </p>
        </div>
      </div>
    </footer>
  )
}