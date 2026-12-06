import { Link } from 'react-router-dom'
import { useAppStore } from '@/stores/app'

/**
 * Renderiza os banners salvos pelo admin (`homepage.banners`).
 *
 * Ate agora o editor permitia criar/editar banners, mas nenhum componente
 * publico lia a lista. Aqui so entram banners ativos e com imagem, na ordem
 * configurada. Links internos usam `Link`; externos usam `<a>`.
 */
export function BannersSection() {
  const banners = useAppStore((s) => s.homepage.banners)

  const active = banners
    .filter((banner) => banner.enabled && banner.image)
    .slice()
    .sort((a, b) => a.order - b.order)

  if (active.length === 0) return null

  return (
    <section className="container-lux py-10 md:py-14" aria-label="Promoções">
      <div className="grid gap-4 sm:grid-cols-2">
        {active.map((banner) => {
          const image = (
            <img
              src={banner.image}
              alt={banner.alt || 'Banner de promoção'}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          )
          const external = /^(https?:\/\/|mailto:|tel:)/i.test(banner.link)

          return (
            <div
              key={banner.id}
              className="overflow-hidden rounded-2xl border border-gold/15 bg-ivory-2/40 dark:border-gold/20 dark:bg-noir-2/40"
            >
              {banner.link ? (
                external ? (
                  <a
                    href={banner.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block aspect-[2/1]"
                  >
                    {image}
                  </a>
                ) : (
                  <Link to={banner.link} className="block aspect-[2/1]">
                    {image}
                  </Link>
                )
              ) : (
                <div className="aspect-[2/1]">{image}</div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
