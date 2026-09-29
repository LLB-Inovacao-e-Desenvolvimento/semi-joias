import { motion, useReducedMotion } from 'motion/react'
import { Quote } from 'lucide-react'
import { TESTIMONIALS } from '@/config/testimonials'
import { SectionTitle } from '../ui/SectionTitle'

export function TestimonialsSection() {
  const reduce = useReducedMotion()

  return (
    <section className="container-lux py-20 md:py-24" aria-labelledby="depoimentos-title">
      <SectionTitle
        eyebrow="Quem compra, recomenda"
        title="O que nossos clientes dizem"
      />
      <div className="grid gap-5 md:grid-cols-3 md:gap-6">
        {TESTIMONIALS.map((t, i) => (
          <motion.figure
            key={t.name}
            initial={reduce ? false : { opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col rounded-2xl border hairline bg-white/50 p-6 transition-all duration-500 hover:border-gold/40 hover:shadow-[0_10px_40px_rgba(212,175,55,0.12)] dark:bg-noir-2/50 md:p-8"
          >
            <Quote className="h-7 w-7 text-gold/50" strokeWidth={1.5} />
            <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-stone-mid dark:text-stone-soft">
              “{t.text}”
            </blockquote>
            <figcaption className="mt-6 border-t hairline pt-4">
              <p className="font-display text-sm font-medium text-noir dark:text-ivory">{t.name}</p>
              <p className="text-[11px] text-stone-mid">{t.city}</p>
              <p className="mt-1 text-[11px] text-gold">{t.product}</p>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  )
}