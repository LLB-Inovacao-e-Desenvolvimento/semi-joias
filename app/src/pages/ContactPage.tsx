import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { MessageCircle, Mail, MapPin, Clock, Send, QrCode } from 'lucide-react'
import { STORE } from '@/config/store'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { openWhatsAppContact } from '@/utils/whatsapp'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useAppStore } from '@/stores/app'

export function ContactPage() {
  usePageMeta('Fale conosco', 'Atendimento pelo WhatsApp, e-mail e redes sociais.')
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const reduce = useReducedMotion()
  const storeConfig = useAppStore((s) => s.storeConfig)

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Informe seu nome.'
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      next.email = 'Informe um e-mail válido.'
    if (!form.message.trim()) next.message = 'Escreva sua mensagem.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSent(true)
    const text = `Olá! Meu nome é ${form.name}.\n\n${form.message}`
    const whatsapp = storeConfig.whatsapp || STORE.whatsapp
    window.open(`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank')
  }

  return (
    <div className="container-lux pt-24 pb-20 lg:pt-36 lg:pb-20">
      <SectionTitle
        eyebrow="Fale conosco"
        title="Estamos aqui para você"
        description="Dúvidas sobre produtos, pedidos ou atendimento personalizado? Fale com a gente."
      />

      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        <motion.form
          initial={reduce ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          onSubmit={submit}
          noValidate
          className="card-lux space-y-5 p-6 md:p-8"
        >
          <h2 className="font-display text-xl font-medium text-noir dark:text-ivory">
            Envie sua mensagem
          </h2>
          <div>
            <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-noir dark:text-ivory">
              Nome
            </label>
            <input
              id="contact-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Seu nome"
              className="input-lux"
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="mt-1.5 text-xs text-red-500">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-noir dark:text-ivory">
              E-mail
            </label>
            <input
              id="contact-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="seu@email.com"
              className="input-lux"
              aria-invalid={!!errors.email}
            />
            {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-noir dark:text-ivory">
              Mensagem
            </label>
            <textarea
              id="contact-message"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Como podemos ajudar?"
              rows={5}
              className="input-lux resize-none"
              aria-invalid={!!errors.message}
            />
            {errors.message && <p className="mt-1.5 text-xs text-red-500">{errors.message}</p>}
          </div>
          <button type="submit" className="btn-gold w-full">
            <Send className="h-4 w-4" strokeWidth={1.75} />
            Enviar pelo WhatsApp
          </button>
          {sent && (
            <p className="rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-center text-sm text-gold-dark dark:text-gold-light">
              Abrimos o WhatsApp para você concluir o envio. Obrigado!
            </p>
          )}
        </motion.form>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className="card-lux p-6">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-medium text-noir dark:text-ivory">
              <MessageCircle className="h-5 w-5 text-gold" strokeWidth={1.75} /> WhatsApp
            </h3>
            <p className="mt-2 text-sm text-stone-mid dark:text-stone-soft">{storeConfig.whatsapp || STORE.whatsapp}</p>
            <button
              type="button"
              onClick={() => openWhatsAppContact(storeConfig.whatsapp || STORE.whatsapp)}
              className="btn-outline mt-4 w-full"
            >
              Chamar agora
            </button>
          </div>
          {(storeConfig.qrCodeUrl || STORE.qrCodeUrl) && (
            <div className="card-lux p-6">
              <h3 className="flex items-center gap-2.5 font-display text-lg font-medium text-noir dark:text-ivory">
                <QrCode className="h-5 w-5 text-gold" strokeWidth={1.75} /> QR Code Pix
              </h3>
              <img
                src={storeConfig.qrCodeUrl || STORE.qrCodeUrl}
                alt="QR Code Pix"
                className="mt-4 w-full max-w-64 h-auto rounded-lg object-cover"
              />
              <p className="mt-2 text-sm text-stone-mid dark:text-stone-soft">Escaneie para pagar com PIX</p>
            </div>
          )}
          <div className="card-lux p-6">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-medium text-noir dark:text-ivory">
              <Mail className="h-5 w-5 text-gold" strokeWidth={1.75} /> E-mail
            </h3>
            <p className="mt-2 text-sm text-stone-mid dark:text-stone-soft">{storeConfig.email || STORE.email}</p>
          </div>
          <div className="card-lux p-6">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-medium text-noir dark:text-ivory">
              <MapPin className="h-5 w-5 text-gold" strokeWidth={1.75} /> Endereço
            </h3>
            <p className="mt-2 text-sm text-stone-mid dark:text-stone-soft">{storeConfig.address || STORE.address}</p>
          </div>
          <div className="card-lux p-6">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-medium text-noir dark:text-ivory">
              <Clock className="h-5 w-5 text-gold" strokeWidth={1.75} /> Horário
            </h3>
            <p className="mt-2 text-sm text-stone-mid dark:text-stone-soft">{storeConfig.hours || STORE.hours}</p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default ContactPage