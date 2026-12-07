import { useMemo } from 'react'
import { Hero } from '@/components/home/Hero'
import { BannersSection } from '@/components/home/BannersSection'
import { HomepageSections } from '@/components/home/HomepageSections'
import { resolveHomepageLayout } from '@/components/home/homepage-sections'
import { useAppStore } from '@/stores/app'
import { usePageMeta } from '@/hooks/usePageMeta'
import { STORE } from '@/config/store'

/**
 * Home publica.
 *
 * A composicao NAO e mais uma lista fixa neste arquivo: quem decide o que
 * aparece (e em que ordem) e `homepage.sections`, a configuracao que o admin
 * salva no banco. `Hero` e `BannersSection` sao blocos de topo e ficam antes
 * do corpo; o resto vem do `HomepageSections`, na ordem configurada.
 */
export default function HomePage() {
  const storeConfig = useAppStore((s) => s.storeConfig)
  const homepage = useAppStore((s) => s.homepage)
  usePageMeta(storeConfig.name || STORE.name, storeConfig.description || STORE.description)

  const layout = useMemo(() => resolveHomepageLayout(homepage.sections), [homepage.sections])

  return (
    <>
      {layout.hero && <Hero />}
      {layout.banners && <BannersSection />}
      <HomepageSections plans={layout.body} />
    </>
  )
}
