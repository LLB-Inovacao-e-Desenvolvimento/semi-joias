import { useMemo } from 'react'
import { useAppStore } from '@/stores/app'
import { ProductGridShopee } from '../product/ProductGridShopee'
import { SectionTitle } from '../ui/SectionTitle'
import { Button } from '../ui/Button'
import {
  resolveProductsSectionConfig,
  selectProductsForSource,
  type ProductsSource,
} from './homepage-sections'

/**
 * Secao de produtos parametrizada.
 *
 * Antes, `FeaturedProducts` renderizava TRES blocos fixos (mais vendidos,
 * novidades e ofertas) de uma vez, ignorando `homepage.sections`. Agora cada
 * secao `products` da configuracao vira UM bloco, com a origem (`config.source`)
 * e o tamanho (`config.limit`) definidos pelo admin.
 */

interface SourceMeta {
  eyebrow: string
  description: string
  defaultTitle: string
  cta?: { to: string; label: string }
}

const SOURCE_META: Record<ProductsSource, SourceMeta> = {
  featured: {
    eyebrow: 'Curadoria',
    description: 'As peças que a loja escolheu para você.',
    defaultTitle: 'Em Destaque',
    cta: { to: '/catalogo', label: 'Ver catálogo completo' },
  },
  bestseller: {
    eyebrow: 'Curadoria',
    description: 'As peças que conquistaram nossos clientes.',
    defaultTitle: 'Mais Vendidos',
    cta: { to: '/catalogo', label: 'Ver mais produtos' },
  },
  new: {
    eyebrow: 'Recém-chegados',
    description: 'As peças mais recentes da nossa coleção.',
    defaultTitle: 'Novidades',
    cta: { to: '/novidades', label: 'Ver todas as novidades' },
  },
  promotion: {
    eyebrow: 'Imperdível',
    description: 'Preços especiais por tempo limitado.',
    defaultTitle: 'Ofertas',
    cta: { to: '/ofertas', label: 'Ver todas as ofertas' },
  },
}

interface ProductsSectionProps {
  /** Titulo configurado no admin; cai no padrao da origem quando vazio. */
  title?: string
  /** `config` cru da secao (`source`, `limit`). */
  config?: Record<string, unknown>
  /** Posicao na home, usada para alternar o fundo visual dos blocos. */
  index?: number
}

export function ProductsSection({ title, config, index = 0 }: ProductsSectionProps) {
  const products = useAppStore((s) => s.products)
  const { source, limit } = resolveProductsSectionConfig(config)
  const selected = useMemo(
    () => selectProductsForSource(products, source, limit),
    [products, source, limit],
  )

  const meta = SOURCE_META[source]
  const heading = title && title.trim().length > 0 ? title.trim() : meta.defaultTitle
  const tinted = index % 2 === 1

  // Secao sem nenhum produto nao renderiza nada: um bloco vazio na vitrine
  // parece defeito, e o admin pode reativar/ajustar a selecao depois.
  if (selected.length === 0) return null

  return (
    <section
      className={
        tinted
          ? 'border-y hairline bg-ivory-2/40 py-20 dark:bg-noir-2/40 md:py-28'
          : 'container-lux py-20 md:py-28'
      }
      aria-label={heading}
    >
      <div className={tinted ? 'container-lux' : undefined}>
        <SectionTitle eyebrow={meta.eyebrow} title={heading} description={meta.description} align="left" />
        <ProductGridShopee products={selected} sectionTitle={heading} fullBleedPhoto />
        {meta.cta && (
          <div className="mt-12 text-center">
            <Button to={meta.cta.to} variant={source === 'promotion' ? 'gold' : 'outline'}>
              {meta.cta.label}
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
