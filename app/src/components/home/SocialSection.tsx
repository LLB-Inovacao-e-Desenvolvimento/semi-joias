import { AtSign, Camera, Globe, MessageCircle, Music2 } from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { SectionTitle } from '../ui/SectionTitle'
import { resolveSocialLinks, type SocialNetwork } from './homepage-content'

/**
 * Secao de redes sociais.
 *
 * Nao existia componente publico para o tipo `social` do modelo de
 * configuracao. Os links sao derivados da configuracao da loja
 * (`storeConfig.instagram/facebook/tiktok/whatsapp`); placeholders como
 * `[FACEBOOK DA LOJA]` sao descartados por `resolveSocialLinks`, para que a
 * vitrine nunca mostre um link para uma rede que a loja nao tem.
 *
 * Os icones de marca (Instagram/Facebook/TikTok) nao existem no lucide-react
 * desta versao; por isso cada rede usa um icone generico proprio.
 */

const ICONS: Record<SocialNetwork, typeof AtSign> = {
  instagram: Camera,
  facebook: Globe,
  tiktok: Music2,
  whatsapp: MessageCircle,
}

interface SocialSectionProps {
  title?: string
}

export function SocialSection({ title }: SocialSectionProps) {
  const storeConfig = useAppStore((s) => s.storeConfig)
  const links = resolveSocialLinks(storeConfig)

  if (links.length === 0) return null

  const heading = title && title.trim().length > 0 ? title.trim() : 'Siga-nos'

  return (
    <section className="border-y hairline bg-ivory-2/40 py-16 dark:bg-noir-2/40 md:py-20" aria-label={heading}>
      <div className="container-lux">
        <SectionTitle
          eyebrow="Redes sociais"
          title={heading}
          description="Acompanhe as novidades, lançamentos e curadorias da loja."
        />
        <div className="flex flex-wrap items-center justify-center gap-3">
          {links.map((link) => {
            const Icon = ICONS[link.network]
            return (
              <a
                key={link.network}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-white/60 px-5 py-3 text-sm font-medium text-noir transition-colors hover:border-gold hover:bg-gold/10 dark:bg-noir-2/60 dark:text-ivory"
              >
                <Icon className="h-4 w-4 text-gold" strokeWidth={1.75} />
                {link.label}
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}
