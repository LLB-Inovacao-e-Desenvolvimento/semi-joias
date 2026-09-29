# Plano de Ação — Catálogo Premium de Joias, Semi Joias e Perfumes

> Base: `doc/prd-joias.md` (PRD completo, 55 seções)
> Prioridade geral: **QUALIDADE > EXPERIÊNCIA DO USUÁRIO > PERFORMANCE > ESTÉTICA > COMPLEXIDADE**

---

## 0. Decisões de Stack e Arquitetura

| Decisão | Escolha | Justificativa (PRD §38) |
|---|---|---|
| Framework | **React + TypeScript + Vite** | Stack sugerida no PRD; SPA com rotas próprias, sem necessidade de SSR |
| Estilo | **Tailwind CSS v4** + design tokens custom | Paleta luxo (preto/dourado/off-white) via tokens CSS |
| Animações | **Motion (Framer Motion)** — `motion/react` | Transições de página, scroll reveal, microinterações |
| 3D | **Three.js + @react-three/fiber + @react-three/drei** | Anel/perfume 3D no hero, partículas douradas, fallback para dispositivos fracos |
| Ícones | **Lucide React** (sugerido no PRD) | Linha fina, elegante |
| Validação | **Zod** (schema de produtos) | Tipos seguros de dados |
| Roteamento | **React Router v7** | URLs amigáveis `/produto/slug` (PRD §33) |
| Estado global | **Zustand** (persist em localStorage) | Carrinho + favoritos sem backend |
| Dados | JSON local + camada de serviço (`services/`) | Estrutura pronta para backend futuro (PRD §50) |
| Imagens | Placeholders elegantes gerados (SVG/CSS + Picsum com seed) | PRD §3: não inventar dados reais; deixar claro |
| Dark/Light | Dark Luxury padrão + Light Luxury (PRD §43) | Toggle com transição suave |

## 0.1 Regra de ouro — placeholders

Nunca inventar dados reais (PRD §3). Tudo configurável em `src/config/store.ts`:

```
[NOME DA LOJA], [WHATSAPP DA LOJA], [INSTAGRAM DA LOJA], [ENDEREÇO],
[EMAIL], [PREÇO]
```

---

## 1. Fase 1 — Fundação (Dia 1)

1. Scaffold Vite + React + TS + Tailwind v4
2. Design tokens: cores (`#0D0D0D`, `#D4AF37`, `#F5F1E8`, `#777777`), tipografia (Playfair Display/Cormorant Garamond + Inter/Montserrat via `@fontsource`), espaçamento, raio, sombras douradas
3. Layout base: Header/Navbar (sticky, glassmorphism, encolhe no scroll) + Footer completo + MobileMenu
4. Tema dark/light + `prefers-reduced-motion`
5. Estrutura de pastas profissional (PRD §37): `components/`, `hooks/`, `services/`, `types/`, `utils/`, `config/`, `constants/`, `data/`
6. Tipos de produto (PRD §34) + schema Zod + dados de exemplo com placeholders

## 2. Fase 2 — Experiência premium (Dia 1–2)

1. **Hero** (§7): imagem premium, slogan, CTAs, fade/slide-up, parallax, brilho dourado, partículas
2. **Animações 3D** (§8): anel 3D girando lentamente (R3F + Drei, metalness dourado), partículas douradas (shaders/Points), detecção de dispositivo fraco → fallback visual; lazy-load do bundle 3D
3. **Seções de destaque** (§19): Mais vendidos, Novidades, Ofertas, Coleção especial, Presentes, Escolha da semana
4. **Categorias** (§9): cards com imagem, nome, descrição, contagem, hover elegante
5. **Cards de produto** (§10): foto, nome, categoria, preço, preço anterior, badge, favoritar, add carrinho, quick view; hover com troca de imagem + elevação
6. **Benefícios** (§23) + **Redes sociais** (§24) + **Sobre** (§22)
7. **Microinterações** (§28) + **Cursor premium** (§30) desktop + **Loading inicial sofisticado** (§42)

## 3. Fase 3 — Núcleo de vendas (Dia 2–3)

1. **Catálogo** (§11): página `/catalogo`, filtros laterais (desktop) / drawer (mobile), ordenação (6 modos), busca (nome, categoria, marca, código, características)
2. **Busca inteligente** (§18): autocomplete + sugestões + produtos recentes
3. **Página do produto** (§12–14): galeria com zoom, miniaturas, swipe mobile, tela cheia; specs por categoria (joias: quilates/peso; semi joias: banho/pedras; perfumes: família olfativa/notas)
4. **Carrinho** (§15): drawer lateral, qtd, subtotal, desconto, total, persist localStorage
5. **WhatsApp** (§16): montar mensagem automática com produtos/qtd/preços/total/códigos, número configurável
6. **Favoritos** (§17): localStorage, página `/favoritos`
7. **Kits e combos** (§21): produtos inclusos, preço individual, preço do kit, economia
8. **Promoções** (§20): desconto %, preço antigo, badge OFERTA

## 4. Fase 4 — Páginas de apoio (Dia 3)

- `/sobre`, `/contato` (form com validação + link WhatsApp), `/politica-de-privacidade`, `/termos`, `/trocas-e-garantia`
- `/novidades`, `/ofertas`, `/joias`, `/semi-joias`, `/perfumes` (filtros pré-selecionados)
- Estados: 404, sem resultados, sem estoque, loading skeleton, erro amigável (§40)

## 5. Fase 5 — Qualidade e revisão (Dia 4)

1. ✅ **Acessibilidade** (§31): contraste AA, alt, teclado, focus states, ARIA, reduced-motion
2. ✅ **Performance** (§32): lazy loading, code splitting (3D separado), imagens otimizadas, skeleton
3. ✅ **SEO** (§33): title, description, OG, URLs amigáveis, structured data
4. ✅ **Responsividade** (§27): testar 320–1920px, mobile-first
5. ✅ **Segunda revisão completa** (§53): caça de bugs, UX, animações, código duplicado
6. ⏳ **Testes** (§49): navegação, busca, filtros, carrinho, WhatsApp, estados
7. ⏳ **README** (§54) completo em `doc/`

## 6. Entregáveis finais

- `joias/` — projeto completo rodando com `npm run dev`
- `joias/doc/` — PRD + README + docs (.md)
- `joias/plan/` — plano de ação (.md)
- Build de produção verificado (`npm run build`)

## 7. Checklist de impecabilidade (§48)

- [ ] Revisar componentes, sem duplicação
- [ ] Responsividade 320–1920px
- [ ] Console limpo, links e navegação funcionando
- [ ] Carrinho/favoritos/filtros/busca testados
- [ ] Animações elegantes, reduced-motion respeitado
- [ ] Acessibilidade AA
- [ ] Performance Lighthouse razoável

---

## Ordem de execução imediata

1. ✅ Ler PRD
2. ✅ Instalar skills 3D (threejs-fundamentals, threejs-animation, threejs-shaders, react-three-fiber)
3. ✅ Criar projeto + fundação (Fase 1)
4. ✅ Hero + 3D + seções (Fase 2)
5. ✅ Núcleo de vendas (Fase 3)
6. ✅ Páginas de apoio (Fase 4)
7. ⏳ Qualidade, revisão, README (Fase 5 — revisão find-bugs concluída e bugs corrigidos; falta README + testes finais)