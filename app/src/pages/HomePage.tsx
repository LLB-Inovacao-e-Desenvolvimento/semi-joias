import { Hero } from '@/components/home/Hero'
import { CategoriesSection } from '@/components/home/CategoriesSection'
import { FeaturedProducts } from '@/components/home/FeaturedProducts'
import { RecentlyViewed } from '@/components/home/RecentlyViewed'
import { TestimonialsSection } from '@/components/home/TestimonialsSection'
import { BenefitsSection } from '@/components/home/BenefitsSection'
import { AboutSection } from '@/components/home/AboutSection'
import { Product3DSection } from '@/components/three/Product3DSection'
import { useAppStore } from '@/stores/app'
import { useSearchParams } from 'react-router-dom'
import { usePageMeta } from '@/hooks/usePageMeta'
import { STORE } from '@/config/store'

export default function HomePage() {
  const [searchParams] = useSearchParams()
  const view3dId = searchParams.get('view3d')
  // A cena 3D precisa do MESMO produto que a loja exibe: o do catalogo
  // hidratado (store), nao o do mock estatico do bundle.
  const storeProducts = useAppStore((s) => s.products)
  const product3D = view3dId ? (storeProducts.find((p) => p.id === view3dId) ?? null) : null
  const storeConfig = useAppStore((s) => s.storeConfig)
  usePageMeta(storeConfig.name || STORE.name, storeConfig.description || STORE.description)
  return (
    <>
      <Hero />
      {product3D && (
        <div className="relative h-[60vh] w-full min-h-[400px]">
          <Product3DSection product={product3D} autoStart hideHints hideFullLink />
        </div>
      )}
      <CategoriesSection />
      <FeaturedProducts />
      <RecentlyViewed />
      <BenefitsSection />
      <TestimonialsSection />
      <AboutSection />
    </>
  )
}