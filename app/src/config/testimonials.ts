export interface Testimonial {
  name: string
  city: string
  product: string
  text: string
}

// Substitua pelos depoimentos reais dos seus clientes quando tiver.
export const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Mariana S.',
    city: 'São Paulo, SP',
    product: 'Pulseira Tennis Banho Ouro',
    text: 'A pulseira chegou em uma caixa lindíssima e a qualidade superou o esperado. Já virei cliente fiel!',
  },
  {
    name: 'Rafaela M.',
    city: 'Belo Horizonte, MG',
    product: 'Perfume Feminino Floral 100ml',
    text: 'Atendimento pelo WhatsApp impecável. O perfume dura o dia todo e a entrega foi rápida.',
  },
  {
    name: 'Carlos E.',
    city: 'Rio de Janeiro, RJ',
    product: 'Alianças Casamento Ouro 18K',
    text: 'Comprei as alianças para o casamento e a peça é ainda mais bonita pessoalmente. Recomendo de olhos fechados.',
  },
]