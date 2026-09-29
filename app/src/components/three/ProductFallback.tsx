import type { Product } from '@/types'

export function ProductFallback({ product }: { product: Product }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img
        src={product.images[0] ?? product.thumbnail}
        alt={product.name}
        className="aspect-[4/5] h-full w-full object-cover"
      />
      <span className="absolute right-4 bottom-4 rounded-full border hairline bg-white/85 px-4 py-2 text-xs font-medium text-noir backdrop-blur dark:bg-noir-3/85 dark:text-ivory">
        Visualização 3D indisponível neste dispositivo
      </span>
    </div>
  )
}