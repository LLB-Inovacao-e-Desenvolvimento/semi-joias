import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { CATEGORIES } from '@/config/navigation'
import { srcSetFor } from '@/data/images'
import { useAppStore } from '@/stores/app'
import { SectionTitle } from '../ui/SectionTitle'

/**
 * Titulo configuravel pelo admin (`homepage.sections[].title`).
 * Sem ele, vale o texto original do site.
 */
interface CategoriesSectionProps {
  title?: string
}

export function CategoriesSection({ title }: CategoriesSectionProps) {
  const reduce = useReducedMotion()
  const { products: storeProducts } = useAppStore()
  const heading = title && title.trim().length > 0 ? title.trim() : 'Encontre a peça perfeita'

  return (
    <section className="container-lux py-20 md:py-28" aria-labelledby="categorias-title">
      <SectionTitle
        eyebrow="Nossas categorias"
        title={heading}
        description="Uma curadoria completa para cada momento e estilo."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
        {CATEGORIES.map((cat, i) => {
          const count = storeProducts.filter((p) => p.category === cat.id).length
          return (
            <motion.div
              key={cat.id}
              initial={reduce ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              <Link
                to={`/${cat.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border hairline bg-white/70 shadow-[0_2px_20px_rgba(13,13,13,0.05)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-gold/40 hover:shadow-[0_14px_44px_rgba(13,13,13,0.12)] dark:bg-noir-2/70 dark:shadow-[0_2px_20px_rgba(0,0,0,0.4)] dark:hover:shadow-[0_14px_44px_rgba(0,0,0,0.5)]"
              >
                <div className="relative aspect-[4/5] shrink-0 overflow-hidden">
                  <img
                    src={cat.image}
                    srcSet={srcSetFor(cat.image)}
                    sizes="(min-width: 768px) 33vw, 100vw"
                    alt={cat.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center transition-transform duration-[1.2s] ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  />
                  <span className="absolute top-4 left-4 rounded-full bg-noir/60 px-3 py-1 text-[10px] font-medium tracking-[0.18em] text-ivory uppercase backdrop-blur-sm">
                    {count} {count === 1 ? 'produto' : 'produtos'}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5 md:p-6">
                  <h3 className="font-display text-xl font-medium tracking-tight text-noir transition-colors duration-300 group-hover:text-gold-dark md:text-2xl dark:text-ivory dark:group-hover:text-gold-light">
                    {cat.name}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-mid dark:text-stone-soft">
                    {cat.description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-gold-dark uppercase transition-all duration-300 group-hover:gap-3 dark:text-gold-light">
                    Explorar <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
