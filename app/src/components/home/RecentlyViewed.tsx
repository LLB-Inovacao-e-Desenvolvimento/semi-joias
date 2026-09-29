import { useMemo } from 'react'
import { useAppStore } from '@/stores/app'
import { useRecentStore } from '@/stores/recent'
import { ProductGrid } from '../product/ProductGrid'
import { SectionTitle } from '../ui/SectionTitle'

export function RecentlyViewed() {
  const ids = useRecentStore((s) => s.ids)
  const { products: storeProducts } = useAppStore()
  const recent = useMemo(() =>
    ids
      .map((id) => storeProducts.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 4),
    [ids, storeProducts]
  )

  if (recent.length === 0) return null

  return (
    <section
      className="border-t hairline bg-ivory-2/40 py-20 dark:bg-noir-2/40 md:py-28"
      aria-labelledby="recentes-title"
    >
      <div className="container-lux">
        <SectionTitle
          eyebrow="Continue de onde parou"
          title="Vistos recentemente"
          description="As peças que você acabou de explorar."
          align="left"
        />
        <ProductGrid products={recent} />
      </div>
    </section>
  )
}