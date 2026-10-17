import type { CategoryInfo, SubcategoryInfo } from '@/types'
import { CATEGORY_IMAGES, unsplash } from '@/data/images'

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'joias',
    name: 'Joias',
    description: 'Ouro, prata e pedras preciosas com certificação de qualidade.',
    image: unsplash(CATEGORY_IMAGES.joias, 800, 65),
  },
  {
    id: 'semi-joias',
    name: 'Semi Joias',
    description: 'Peças banhadas com acabamento impecável para o dia a dia.',
    image: unsplash(CATEGORY_IMAGES['semi-joias'], 800, 65),
  },
  {
    id: 'perfumes',
    name: 'Perfumes',
    description: 'Fragrâncias nacionais e importadas para todas as ocasiões.',
    image: unsplash(CATEGORY_IMAGES.perfumes, 800, 65),
  },
]

export const SUBCATEGORIES: SubcategoryInfo[] = [
  { id: 'aneis', name: 'Anéis', category: 'joias' },
  { id: 'aliancas', name: 'Alianças', category: 'joias' },
  { id: 'brincos', name: 'Brincos', category: 'joias' },
  { id: 'colares', name: 'Colares', category: 'joias' },
  { id: 'pulseiras', name: 'Pulseiras', category: 'joias' },
  { id: 'pingentes', name: 'Pingentes', category: 'joias' },
  { id: 'aneis', name: 'Anéis', category: 'semi-joias' },
  { id: 'brincos', name: 'Brincos', category: 'semi-joias' },
  { id: 'colares', name: 'Colares', category: 'semi-joias' },
  { id: 'pulseiras', name: 'Pulseiras', category: 'semi-joias' },
  { id: 'conjuntos', name: 'Conjuntos', category: 'semi-joias' },
  { id: 'pingentes', name: 'Pingentes', category: 'semi-joias' },
  { id: 'femininos', name: 'Femininos', category: 'perfumes' },
  { id: 'masculinos', name: 'Masculinos', category: 'perfumes' },
  { id: 'unissex', name: 'Unissex', category: 'perfumes' },
  { id: 'kits', name: 'Kits', category: 'perfumes' },
  { id: 'importados', name: 'Importados', category: 'perfumes' },
  { id: 'nacionais', name: 'Nacionais', category: 'perfumes' },
]

export const BENEFITS = [
  { icon: 'gem', title: 'Qualidade garantida', text: 'Peças selecionadas e certificadas.' },
  { icon: 'heart', title: 'Atendimento personalizado', text: 'Curadoria e atenção em cada pedido.' },
  { icon: 'shield', title: 'Compra segura', text: 'Pagamento e dados protegidos.' },
  { icon: 'truck', title: 'Envio rápido', text: 'Entrega com embalagem especial.' },
  { icon: 'package', title: 'Embalagem especial', text: 'Apresentação digna de presente.' },
  { icon: 'badge', title: 'Garantia', text: 'Suporte pós-venda dedicado.' },
]

export const NAV_LINKS = [
  { label: 'Início', to: '/' },
  { label: 'Joias', to: '/joias' },
  { label: 'Semi Joias', to: '/semi-joias' },
  { label: 'Perfumes', to: '/perfumes' },
  { label: 'Novidades', to: '/novidades' },
  { label: 'Ofertas', to: '/ofertas' },
  { label: 'Sobre nós', to: '/sobre' },
  { label: 'Contato', to: '/contato' },
  { label: 'Login', to: '/login' },
]