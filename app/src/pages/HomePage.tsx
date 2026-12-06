import { Hero } from '@/components/home/Hero'
import { BannersSection } from '@/components/home/BannersSection'
import { CategoriesSection } from '@/components/home/CategoriesSection'
import { FeaturedProducts } from '@/components/home/FeaturedProducts'
import { BenefitsSection } from '@/components/home/BenefitsSection'
import { AboutSection } from '@/components/home/AboutSection'
import { useAppStore } from '@/stores/app'
import { usePageMeta } from '@/hooks/usePageMeta'
import { STORE } from '@/config/store'

export default function HomePage() {
  const storeConfig = useAppStore((s) => s.storeConfig)
  usePageMeta(storeConfig.name || STORE.name, storeConfig.description || STORE.description)
  return (
    <>
      <Hero />
      <BannersSection />
      <CategoriesSection />
      <FeaturedProducts />
      <BenefitsSection />
      <AboutSection />
    </>
  )
}
