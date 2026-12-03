import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'

function PromoItems({ banner }: { banner: string }) {
  return (
    <div className="flex shrink-0 items-center">
      {Array.from({ length: 4 }).map((_, i) => (
        <span
          key={i}
          className="flex items-center gap-8 pr-8 text-[10px] font-medium tracking-[0.22em] text-ivory/90 uppercase"
        >
          {banner}
          <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
        </span>
      ))}
    </div>
  )
}

export function PromoBar() {
  const storeConfig = useAppStore((s) => s.storeConfig)
  const banner = storeConfig.promoBanner || STORE.promoBanner
  if (!banner) return null
  return (
    <div className="relative overflow-hidden bg-noir py-1.5 max-w-full">
      <div className="flex w-max animate-marquee max-w-[200%]">
        <PromoItems banner={banner} />
        <PromoItems banner={banner} />
      </div>
    </div>
  )
}