import { motion, useReducedMotion } from 'motion/react'
import { Camera, Mail, MessageCircle } from 'lucide-react'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { ABOUT_IMG } from '@/data/images'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { openWhatsAppContact } from '@/utils/whatsapp'
import { usePageMeta } from '@/hooks/usePageMeta'

export function AboutPage() {
  usePageMeta('Sobre nós', 'Conheça nossa história e o cuidado em cada peça.')
  const reduce = useReducedMotion()
  const storeConfig = useAppStore((s) => s.storeConfig)

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <SectionTitle
        eyebrow="Nossa história"
        title="Quem somos"
        description={storeConfig.description || STORE.description}
      />

      <div className="grid items-center gap-12 lg:grid-cols-2">
        <motion.div
          initial={reduce ? false : { opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden rounded-3xl border hairline"
        >
          <img
            src={ABOUT_IMG}
            alt="A loja"
            loading="lazy"
            className="aspect-square w-full object-cover"
          />
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-6"
        >
          <div>
            <h2 className="font-display text-2xl font-medium text-noir dark:text-ivory">História</h2>
            <p className="mt-3 leading-relaxed text-stone-mid dark:text-stone-soft">
              [HISTÓRIA DA LOJA — texto placeholder. Descreva a trajetória da marca, sua fundação,
              sua paixão por joias, semi joias e perfumes, e o cuidado com cada peça.]
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-medium text-noir dark:text-ivory">Missão</h2>
            <p className="mt-3 leading-relaxed text-stone-mid dark:text-stone-soft">
              [MISSÃO DA LOJA — texto placeholder. O propósito da marca e o que ela busca entregar
              aos clientes.]
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-medium text-noir dark:text-ivory">Valores</h2>
            <p className="mt-3 leading-relaxed text-stone-mid dark:text-stone-soft">
              [VALORES DA LOJA — texto placeholder. Qualidade, ética, atendimento e exclusividade.]
            </p>
          </div>
        </motion.div>
      </div>

      <div className="mt-20 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: MessageCircle,
            title: 'WhatsApp',
            text: storeConfig.whatsapp || STORE.whatsapp,
            action: openWhatsAppContact,
            label: 'Chamar no WhatsApp',
          },
          {
            icon: Camera,
            title: 'Instagram',
            text: storeConfig.instagram || STORE.instagram,
            label: 'Seguir',
          },
          { icon: Mail, title: 'E-mail', text: storeConfig.email || STORE.email, label: 'Enviar e-mail' },
        ].map((item, i) => (
          <motion.div
            key={item.title}
            initial={reduce ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: i * 0.1 }}
            className="card-lux p-6 text-center"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 bg-gold/5 text-gold">
              <item.icon className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <h3 className="mt-4 font-display text-lg font-medium text-noir dark:text-ivory">
              {item.title}
            </h3>
            <p className="mt-1 text-sm text-stone-mid dark:text-stone-soft">{item.text}</p>
            {item.action && (
              <button
                type="button"
                onClick={() => item.action(storeConfig.whatsapp || STORE.whatsapp)}
                className="btn-outline mt-4"
              >
                {item.label}
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export default AboutPage