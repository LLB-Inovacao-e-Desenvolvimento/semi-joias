import { useState, type FormEvent } from 'react'
import { Mail, MessageCircle, Send } from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { SectionTitle } from '../ui/SectionTitle'
import { Button } from '../ui/Button'
import { resolveNewsletterTarget } from './homepage-content'

/**
 * Secao de newsletter.
 *
 * IMPORTANTE — esta secao nao cria tabela de assinantes e nao finge gravar
 * nada. O schema nao tem (e nao ganhou, nesta mudanca) uma tabela de
 * newsletter; inventar uma persistencia sem migration seria mostrar ao
 * visitante um "cadastrado" que nao existe.
 *
 * O que ela faz de verdade: encaminha o interesse para o canal de contato que
 * a loja ja usa — WhatsApp (com a mensagem pronta) ou e-mail (`mailto:`). O
 * formulario e, portanto, um atalho de atendimento, nao uma lista de
 * assinantes.
 */

interface NewsletterSectionProps {
  title?: string
}

export function NewsletterSection({ title }: NewsletterSectionProps) {
  const storeConfig = useAppStore((s) => s.storeConfig)
  const target = resolveNewsletterTarget(storeConfig)
  const [email, setEmail] = useState('')

  const heading = title && title.trim().length > 0 ? title.trim() : 'Receba novidades'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (target.kind === 'none') return

    const typed = email.trim()
    const message = typed
      ? `Olá! Quero receber as novidades da loja. Meu e-mail é: ${typed}`
      : 'Olá! Quero receber as novidades da loja.'

    if (target.kind === 'whatsapp') {
      window.open(
        `${target.href}?text=${encodeURIComponent(message)}`,
        '_blank',
        'noopener,noreferrer',
      )
      return
    }

    const subject = 'Novidades da loja'
    const body = typed
      ? `Quero receber as novidades da loja. Meu e-mail é: ${typed}`
      : 'Quero receber as novidades da loja.'
    window.open(
      `${target.href}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <section className="container-lux py-20 md:py-24" aria-labelledby="newsletter-title">
      <div className="rounded-3xl border hairline bg-white/60 p-8 text-center dark:bg-noir-2/50 md:p-12">
        <SectionTitle
          eyebrow="Newsletter"
          title={heading}
          description="Deixe seu e-mail e fale com a loja para receber as novidades em primeira mão."
        />

        {target.kind === 'none' ? (
          <div className="flex justify-center">
            <Button to="/contato" variant="outline">
              Falar com a loja
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mx-auto mt-2 flex max-w-lg flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="newsletter-email">
              Seu e-mail
            </label>
            <div className="relative flex-1">
              <Mail
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-mid"
                strokeWidth={1.75}
              />
              <input
                id="newsletter-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full rounded-xl border border-gold/20 bg-white py-3 pl-11 pr-4 text-sm text-noir placeholder-stone-mid focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
              />
            </div>
            <Button type="submit" className="justify-center">
              {target.kind === 'whatsapp' ? (
                <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Send className="h-4 w-4" strokeWidth={1.75} />
              )}
              {target.label}
            </Button>
          </form>
        )}

        <p className="mt-4 text-xs text-stone-mid dark:text-stone-soft">
          Ao continuar, você fala com a loja pelo canal oficial de atendimento — nenhuma lista de
          assinantes é armazenada.
        </p>
      </div>
    </section>
  )
}
