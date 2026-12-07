import { motion, useReducedMotion } from 'motion/react'
import { BadgeCheck, Gem, HeartHandshake, Package, ShieldCheck, Truck } from 'lucide-react'
import { SectionTitle } from '../ui/SectionTitle'

const ICONS = {
  gem: Gem,
  heart: HeartHandshake,
  shield: ShieldCheck,
  truck: Truck,
  package: Package,
  badge: BadgeCheck,
}

const BENEFITS = [
  { icon: 'gem', title: 'Qualidade garantida', text: 'Peças selecionadas com certificação.' },
  { icon: 'heart', title: 'Atendimento personalizado', text: 'Curadoria e atenção em cada pedido.' },
  { icon: 'shield', title: 'Compra segura', text: 'Pagamento e dados protegidos.' },
  { icon: 'truck', title: 'Envio rápido', text: 'Entrega com embalagem especial.' },
  { icon: 'package', title: 'Embalagem especial', text: 'Apresentação digna de presente.' },
  { icon: 'badge', title: 'Garantia', text: 'Suporte pós-venda dedicado.' },
] as const

/**
 * Titulo configuravel pelo admin (`homepage.sections[].title`).
 * Sem ele, vale o texto original do site.
 */
interface BenefitsSectionProps {
  title?: string
}

export function BenefitsSection({ title }: BenefitsSectionProps) {
  const reduce = useReducedMotion()
  const heading = title && title.trim().length > 0 ? title.trim() : 'Uma experiência acima de tudo'

  return (
    <section className="container-lux py-20 md:py-24" aria-labelledby="beneficios-title">
      <SectionTitle
        eyebrow="Por que escolher"
        title={heading}
      />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
        {BENEFITS.map((benefit, i) => {
          const Icon = ICONS[benefit.icon]
          return (
            <motion.div
              key={benefit.title}
              initial={reduce ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: (i % 3) * 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="group rounded-2xl border hairline bg-white/50 p-6 text-center transition-all duration-500 hover:border-gold/40 hover:shadow-[0_10px_40px_rgba(212,175,55,0.12)] dark:bg-noir-2/50 md:p-8"
            >
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/30 bg-gold/5 text-gold transition-all duration-500 group-hover:scale-110 group-hover:bg-gold/15">
                <Icon className="h-6 w-6" strokeWidth={1.5} />
              </span>
              <h3 className="mt-4 font-display text-lg font-medium text-noir dark:text-ivory">
                {benefit.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-mid dark:text-stone-soft">
                {benefit.text}
              </p>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}