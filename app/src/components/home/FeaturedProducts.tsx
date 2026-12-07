import { useMemo } from 'react'
import { useAppStore } from '@/stores/app'
import { ProductGridShopee } from '../product/ProductGridShopee'
import { SectionTitle } from '../ui/SectionTitle'
import { Button } from '../ui/Button'

export function FeaturedProducts() {
  const { products: storeProducts } = useAppStore()
  const bestSellers = useMemo(() => storeProducts.filter(p => p.bestSeller), [storeProducts])
  const news = useMemo(() => [...storeProducts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8), [storeProducts])
  const promotions = useMemo(() => storeProducts.filter(p => p.promotion), [storeProducts])

  return (
    <>
      <section
        className="border-y hairline bg-ivory-2/40 py-20 dark:bg-noir-2/40 md:py-28"
        aria-labelledby="mais-vendidos-title"
      >
        <div className="container-lux">
          <SectionTitle
            eyebrow="Curadoria"
            title="Mais vendidos"
            description="As peças que conquistaram nossos clientes."
            align="left"
          />
          <ProductGridShopee products={bestSellers} sectionTitle="Mais vendidos" fullBleedPhoto />
        </div>
      </section>

      <section className="container-lux py-20 md:py-28" aria-labelledby="novidades-title">
        <SectionTitle
          eyebrow="Recém-chegados"
          title="Novidades"
          description="As peças mais recentes da nossa coleção."
          align="left"
        />
        <ProductGridShopee products={news} sectionTitle="Novidades" fullBleedPhoto />
        <div className="mt-12 text-center">
          <Button to="/novidades" variant="outline">
            Ver todas as novidades
          </Button>
        </div>
      </section>

      {promotions.length > 0 && (
        <section
          className="border-y hairline bg-ivory-2/40 py-20 dark:bg-noir-2/40 md:py-28"
          aria-labelledby="ofertas-title"
        >
          <div className="container-lux">
            <SectionTitle
              eyebrow="Imperdível"
              title="Ofertas da semana"
              description="Preços especiais por tempo limitado."
              align="left"
            />
            <ProductGridShopee products={promotions} sectionTitle="Ofertas" fullBleedPhoto />
            <div className="mt-12 text-center">
              <Button to="/ofertas" variant="gold">
                Ver todas as ofertas
              </Button>
            </div>
          </div>
        </section>
      )}
    </>
  )
}