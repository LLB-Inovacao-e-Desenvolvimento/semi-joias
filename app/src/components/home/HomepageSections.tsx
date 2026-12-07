import { useMemo } from 'react'
import { useAppStore } from '@/stores/app'
import { CategoriesSection } from './CategoriesSection'
import { ProductsSection } from './ProductsSection'
import { BenefitsSection } from './BenefitsSection'
import { SocialSection } from './SocialSection'
import { NewsletterSection } from './NewsletterSection'
import { AboutSection } from './AboutSection'
import { resolveHomepageLayout, type HomepageSectionPlan } from './homepage-sections'

/**
 * Renderiza o CORPO da home conforme `homepage.sections`.
 *
 * Cada secao configurada pelo admin vira exatamente um bloco, na ordem salva.
 * O mapa abaixo e a unica fonte de verdade de "type -> componente"; um `type`
 * desconhecido nao quebra a home (e simplesmente nao renderiza).
 *
 * `hero` e `banners` NAO entram aqui: sao blocos de topo e ficam a cargo do
 * `HomePage`, que usa `resolveHomepageLayout` para saber se devem aparecer.
 */

interface HomepageSectionsProps {
  /** Secoes ja resolvidas. Se ausente, usa as do store. */
  plans?: HomepageSectionPlan[]
}

export function HomepageSections({ plans }: HomepageSectionsProps) {
  const homepage = useAppStore((s) => s.homepage)

  const body = useMemo(
    () => plans ?? resolveHomepageLayout(homepage.sections).body,
    [plans, homepage.sections],
  )

  return (
    <>
      {body.map((plan, index) => {
        switch (plan.type) {
          case 'categories':
            return <CategoriesSection key={plan.id} title={plan.title} />
          case 'products':
            return <ProductsSection key={plan.id} title={plan.title} config={plan.config} index={index} />
          case 'benefits':
            return <BenefitsSection key={plan.id} title={plan.title} />
          case 'social':
            return <SocialSection key={plan.id} title={plan.title} />
          case 'newsletter':
            return <NewsletterSection key={plan.id} title={plan.title} />
          case 'institutional':
            return <AboutSection key={plan.id} title={plan.title} />
          default:
            return null
        }
      })}
    </>
  )
}
