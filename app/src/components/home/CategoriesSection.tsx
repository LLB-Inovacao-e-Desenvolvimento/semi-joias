import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { CATEGORIES } from '@/config/navigation'
import { useAppStore } from '@/stores/app'
import { SectionTitle } from '../ui/SectionTitle'

export function CategoriesSection() {
  const reduce = useReducedMotion()
  const { products: storeProducts } = useAppStore()

  return (
    <section className="container-lux py-20 md:py-28" aria-labelledby="categorias-title">
      <SectionTitle
        eyebrow="Nossas categorias"
        title="Encontre a peça perfeita"
        description="Uma curadoria completa para cada momento e estilo."
      />

      <div className="grid grid-cols-2 gap-4 md:gap-7">
        {CATEGORIES.map((cat, i) => {
          const count = storeProducts.filter((p) => p.category === cat.id).length
          const isLast = i === CATEGORIES.length - 1
          return (
            <motion.div
              key={cat.id}
              initial={reduce ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              className={isLast ? 'col-span-2' : undefined}
            >
              <Link
                to={`/${cat.id}`}
                className="group relative block overflow-hidden rounded-3xl border hairline"
              >
                <div className={isLast ? 'aspect-[2/1] overflow-hidden' : 'aspect-square overflow-hidden'}>
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-110"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-noir/85 via-noir/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                  <p className="text-[10px] font-medium tracking-[0.3em] text-gold-light uppercase">
                    {count} {count === 1 ? 'produto' : 'produtos'}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-medium text-ivory md:text-3xl">
                    {cat.name}
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-ivory/70">
                    {cat.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold-light transition-all duration-300 group-hover:gap-3.5">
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