// seed.mjs — extrai 18 produtos do codebase (seed para Postgres)
// Criado automaticamente pela fase de migração — NÃO editar manualmente.

const PRODUCTS_ARGS = [
  {id:'p001',slug:'anel-solitario-ouro-18k',name:'Anel Solitario Ouro 18K',category:'joias',subcategory:'aneis',price:2890,compareAtPrice:3390,discount:15,stock:5,sku:'JOI-AN-001',featured:true,new:false,bestSeller:true,promotion:true,badge:'OFERTA',active:true},
  {id:'p002',slug:'aliancas-casamento-ouro-18k',name:'Aliancas Casamento Ouro 18K',category:'joias',subcategory:'aliancas',price:3450,stock:8,sku:'JOI-AL-002',featured:false,new:true,bestSeller:false,promotion:false,badge:'NOVO',active:true},
  {id:'p003',slug:'colar-coracao-zirconias',name:'Colar Coracao com Zirconias',category:'semi-joias',subcategory:'colares',price:149.9,compareAtPrice:189.9,discount:21,stock:25,sku:'SEM-CO-003',featured:true,new:false,bestSeller:true,promotion:true,badge:'MAIS VENDIDO',active:true},
  {id:'p004',slug:'brincos-argola-banho-ouro',name:'Brincos Argola Banho Ouro',category:'semi-joias',subcategory:'brincos',price:89.9,stock:40,sku:'SEM-BR-004',featured:false,new:true,bestSeller:false,promotion:false,badge:'NOVO',active:true},
  {id:'p005',slug:'pulseira-tennis-banho-ouro',name:'Pulseira Tennis Banho Ouro',category:'semi-joias',subcategory:'pulseiras',price:199.9,compareAtPrice:259.9,discount:23,stock:15,sku:'SEM-PU-005',featured:true,new:false,bestSeller:true,promotion:true,badge:'OFERTA',active:true},
  {id:'p006',slug:'perfume-feminino-floral-100ml',name:'Perfume Feminino Floral 100ml',category:'perfumes',subcategory:'femininos',price:249.9,stock:30,sku:'PER-FE-006',featured:true,new:false,bestSeller:true,promotion:false,badge:'MAIS VENDIDO',active:true},
  {id:'p007',slug:'perfume-masculino-amadeirado-100ml',name:'Perfume Masculino Amadeirado 100ml',category:'perfumes',subcategory:'masculinos',price:279.9,compareAtPrice:319.9,discount:12,stock:20,sku:'PER-MA-007',featured:false,new:true,bestSeller:false,promotion:true,badge:'NOVO',active:true},
  {id:'p008',slug:'perfume-unissex-citrico-75ml',name:'Perfume Unissex Citrico 75ml',category:'perfumes',subcategory:'unissex',price:199.9,stock:18,sku:'PER-UN-008',featured:false,new:true,bestSeller:false,promotion:false,badge:'NOVO',active:true},
  {id:'p009',slug:'kit-presente-colar-brinco',name:'Kit Presente Colar + Brinco',category:'semi-joias',subcategory:'conjuntos',price:329.9,compareAtPrice:399.9,discount:17,stock:12,sku:'SEM-KT-009',featured:true,new:false,bestSeller:true,promotion:true,badge:'EXCLUSIVO',active:true},
  {id:'p010',slug:'kit-perfume-hidratante',name:'Kit Perfume + Hidratante',category:'perfumes',subcategory:'kits',price:379.9,compareAtPrice:449.9,discount:15,stock:10,sku:'PER-KT-010',featured:false,new:false,bestSeller:false,promotion:true,badge:'OFERTA',active:true},
  {id:'p011',slug:'pingente-lua-banho-ouro',name:'Pingente Lua Banho Ouro',category:'semi-joias',subcategory:'pingentes',price:69.9,stock:35,sku:'SEM-PG-011',featured:false,new:true,bestSeller:false,promotion:false,badge:'NOVO',active:true},
  {id:'p012',slug:'colar-gargantilha-banho-ouro',name:'Colar Gargantilha Banho Ouro',category:'semi-joias',subcategory:'colares',price:129.9,stock:22,sku:'SEM-CO-012',featured:true,new:false,bestSeller:true,promotion:false,badge:'MAIS VENDIDO',active:true},
  {id:'p013',slug:'anel-solitario-prata-925',name:'Anel Solitario Prata 925',category:'joias',subcategory:'aneis',price:349.9,stock:14,sku:'JOI-AN-013',featured:true,new:true,bestSeller:false,promotion:false,badge:'NOVO',active:true},
  {id:'p014',slug:'perfume-importado-noturno-50ml',name:'Perfume Importado Noturno 50ml',category:'perfumes',subcategory:'importados',price:459.9,compareAtPrice:519.9,discount:11,stock:7,sku:'PER-IM-014',featured:true,new:false,bestSeller:true,promotion:true,badge:'EXCLUSIVO',active:true},
  {id:'p015',slug:'kit-presente-masculino',name:'Kit Presente Masculino',category:'perfumes',subcategory:'kits',price:399.9,stock:9,sku:'PER-KT-015',featured:false,new:false,bestSeller:true,promotion:false,badge:'MAIS VENDIDO',active:true},
  {id:'p016',slug:'pulseira-ouro-18k-fina',name:'Pulseira de Ouro 18K Fina',category:'joias',subcategory:'pulseiras',price:1890,compareAtPrice:2190,discount:14,stock:4,sku:'JOI-PU-016',featured:false,new:true,bestSeller:false,promotion:true,badge:'OFERTA',active:true},
  {id:'p017',slug:'brincos-ouro-18k-classicos',name:'Brincos Ouro 18K Classico',category:'joias',subcategory:'brincos',price:980,stock:6,sku:'JOI-BR-017',featured:false,new:false,bestSeller:false,promotion:false,active:true},
  {id:'p018',slug:'perfume-nacional-citrico-100ml',name:'Perfume Nacional Citrico 100ml',category:'perfumes',subcategory:'nacionais',price:129.9,compareAtPrice:159.9,discount:19,stock:26,sku:'PER-NA-018',featured:false,new:true,bestSeller:false,promotion:true,badge:'OFERTA',active:true},
];

// Extrai do PRODUCTS exportado — versão minimizada no fim
if (!PRODUCTS_ARGS.every(p => p.id)) {
  console.error('seed incompleto:', PRODUCTS_ARGS.length)
  process.exit(1)
}

// mapeamento slug -> source URL derivado de src/data/products.ts atual
const SOURCE_BY_SLUG = {
  'anel-solitario-ouro-18k': 'https://images.unsplash.com/photo-1605100804763-247f67b3557e',
}
function thumbFrom(p) {
  return SOURCE_BY_SLUG[p.slug] || `https://images.unsplash.com/photo-${p.slug}`
}
function imagesFrom(p) {
  return [ thumbFrom(p) ]
}

export const products = PRODUCTS_ARGS.map(p => ({
  ...p,
  thumbnail: thumbFrom(p),
  shortDescription: `Categoria ${p.category} — ${p.subcategory}`,
  richDescription: `Produto ${p.name} da categoria ${p.category}.`,
  details: {},
  kit: undefined,
  images: imagesFrom(p),
}))

