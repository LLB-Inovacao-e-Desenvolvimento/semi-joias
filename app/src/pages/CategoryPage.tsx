import { CatalogPage } from './CatalogPage'

export function CategoryPage({ initialCategory }: { initialCategory?: string }) {
  return (
    <CatalogPage key={initialCategory} initialCategory={initialCategory} />
  )
}

export default CategoryPage