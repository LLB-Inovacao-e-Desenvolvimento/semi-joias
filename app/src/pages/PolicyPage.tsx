import { motion, useReducedMotion } from 'motion/react'
import { usePageMeta } from '@/hooks/usePageMeta'

const POLICIES = {
  'politica-de-privacidade': {
    title: 'Política de Privacidade',
    sections: [
      {
        heading: '1. Coleta de dados',
        body: '[POLÍTICA DE PRIVACIDADE — texto placeholder. Descreva quais dados são coletados, como nome, contato e preferências de navegação.]',
      },
      {
        heading: '2. Uso das informações',
        body: '[USO DAS INFORMAÇÕES — texto placeholder. Descreva como os dados são utilizados para atendimento, envio de pedidos e comunicação.]',
      },
      {
        heading: '3. Compartilhamento',
        body: '[COMPARTILHAMENTO — texto placeholder. Descreva com quem os dados podem ser compartilhados e em quais situações.]',
      },
      {
        heading: '4. Seus direitos',
        body: '[DIREITOS DO USUÁRIO — texto placeholder. Descreva como o cliente pode acessar, corrigir ou excluir seus dados.]',
      },
      {
        heading: '5. Cookies',
        body: '[COOKIES — texto placeholder. Descreva o uso de cookies e ferramentas de análise de navegação.]',
      },
    ],
  },
  termos: {
    title: 'Termos de Uso',
    sections: [
      {
        heading: '1. Aceitação dos termos',
        body: '[TERMOS DE USO — texto placeholder. Ao utilizar o site, o cliente concorda com os termos descritos aqui.]',
      },
      {
        heading: '2. Produtos e preços',
        body: '[PRODUTOS E PREÇOS — texto placeholder. Descreva como produtos, preços e disponibilidade são apresentados.]',
      },
      {
        heading: '3. Pedidos e pagamento',
        body: '[PEDIDOS E PAGAMENTO — texto placeholder. Descreva o fluxo de pedidos, confirmação e formas de pagamento.]',
      },
      {
        heading: '4. Propriedade intelectual',
        body: '[PROPRIEDADE INTELECTUAL — texto placeholder. Descreva os direitos sobre conteúdo, imagens e marca.]',
      },
    ],
  },
  'trocas-e-garantia': {
    title: 'Trocas e Garantia',
    sections: [
      {
        heading: '1. Política de trocas',
        body: '[TROCAS — texto placeholder. Descreva prazos e condições para troca de produtos.]',
      },
      {
        heading: '2. Condições do produto',
        body: '[CONDIÇÕES — texto placeholder. Descreva as condições para aceitação de devolução.]',
      },
      {
        heading: '3. Garantia',
        body: '[GARANTIA — texto placeholder. Descreva a garantia oferecida pela loja e seus termos.]',
      },
      {
        heading: '4. Como solicitar',
        body: '[COMO SOLICITAR — texto placeholder. Descreva o processo para solicitar troca ou garantia pelo WhatsApp.]',
      },
    ],
  },
}

export function PolicyPage({ page }: { page: keyof typeof POLICIES }) {
  usePageMeta(POLICIES[page].title, 'Políticas e condições da loja.')
  const policy = POLICIES[page]
  const reduce = useReducedMotion()

  return (
    <div className="container-lux max-w-3xl pt-24 pb-20 lg:pt-36 lg:pb-20">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="eyebrow">Informações</p>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-noir dark:text-ivory md:text-5xl">
          {policy.title}
        </h1>
        <p className="mt-4 text-sm text-stone-mid">
          Última atualização: [DATA — placeholder]
        </p>
      </motion.div>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="mt-10 space-y-8"
      >
        {policy.sections.map((section) => (
          <section key={section.heading} className="rounded-2xl border hairline bg-white/50 p-6 dark:bg-noir-2/50 md:p-8">
            <h2 className="font-display text-xl font-medium text-noir dark:text-ivory">
              {section.heading}
            </h2>
            <p className="mt-3 leading-relaxed text-stone-mid dark:text-stone-soft">{section.body}</p>
          </section>
        ))}
      </motion.div>
    </div>
  )
}

export default PolicyPage