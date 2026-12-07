import { motion, useReducedMotion } from 'motion/react'
import { ABOUT_IMG } from '@/data/images'
import { Button } from '../ui/Button'

/**
 * Titulo configuravel pelo admin (`homepage.sections[].title`).
 * Sem ele, vale o texto original do site.
 */
interface AboutSectionProps {
  title?: string
}

export function AboutSection({ title }: AboutSectionProps) {
  const reduce = useReducedMotion()
  const heading = title && title.trim().length > 0 ? title.trim() : undefined

  return (
    <section className="container-lux py-20 md:py-28" aria-labelledby="sobre-title">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <motion.div
          initial={reduce ? false : { opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          <div className="overflow-hidden rounded-3xl border hairline">
            <img
              src={ABOUT_IMG}
              alt="Interior da loja"
              loading="lazy"
              className="aspect-square w-full object-cover transition-transform duration-[1.4s] hover:scale-105"
            />
          </div>
          <div className="absolute -right-4 -bottom-6 hidden rounded-2xl border border-gold/25 bg-ivory px-6 py-5 shadow-xl dark:bg-noir-2 md:block">
            <p className="font-display text-3xl font-semibold text-gradient-gold">100%</p>
            <p className="mt-1 text-[10px] tracking-[0.25em] text-stone-mid uppercase">
              Satisfação garantida
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="eyebrow">Nossa história</span>
          <h2 className="mt-5 font-display text-3xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
            {heading ? (
              heading
            ) : (
              <>
                Uma tradição em <span className="text-gradient-gold">brilho</span> e
                sofisticação
              </>
            )}
          </h2>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-mid dark:text-stone-soft">
            [HISTÓRIA DA LOJA — texto placeholder. Descreva a trajetória da marca,
            sua fundação, sua paixão por joias e o cuidado com cada peça.]
          </p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-stone-mid dark:text-stone-soft">
            Nossa missão é proporcionar momentos especiais através de peças que
            traduzem elegância, qualidade e exclusividade. [MISSÃO E VALORES DA LOJA].
          </p>
          <ul className="mt-6 space-y-2.5 text-sm text-noir dark:text-ivory">
            <li className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Seleção criteriosa de fornecedores
            </li>
            <li className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Garantia e suporte pós-venda
            </li>
            <li className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Atendimento personalizado
            </li>
          </ul>
          <div className="mt-8">
            <Button to="/sobre" variant="outline">
              Conheça nossa história
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}