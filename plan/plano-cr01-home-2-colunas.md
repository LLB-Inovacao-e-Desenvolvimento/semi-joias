# Plano de Ação — CR 01: Imagens e Layout dos Produtos na Home

**Base:** `docs/CR-01-Imagens-e-layout-dos-produtos.md`
**Escopo:** Somente a seção de produtos da Home (2 colunas desktop/tablet, 1 coluna mobile, imagens menores, espaçamento adequado)
**Status:** ✅ Implementado (build + lint OK)

---

## 1. Diagnóstico (análise do código atual)

| Arquivo | Estado atual |
|---|---|
| `app/src/components/product/ProductGrid.tsx` (linhas 29–32) | O prop `columns` é código morto: as duas branches geram a mesma string `grid-cols-2 gap-4 md:gap-6`. Ou seja, **2 colunas em todos os breakpoints**, inclusive mobile — viola o CR §8 (1 coluna no celular quando necessário) |
| `app/src/components/home/FeaturedProducts.tsx` | "Mais vendidos" passa `columns={2}`; "Novidades" e "Ofertas" usam o default — os três caem no mesmo grid |
| `app/src/components/product/ProductCard.tsx` (linha 56) | Imagem `aspect-square` + `object-cover` (proporção preservada, sem distorção) — manter |
| `app/src/index.css` (linhas 79–81) | `container-lux` já em `max-w-[1040px]` — não mexer |
| Catálogo, Favoritos, Relacionados, Novidades/Ofertas (páginas) | Usam o default do `ProductGrid` — **fora do escopo do CR** |

## 2. Alterações a implementar

### Passo 1 — `ProductGrid.tsx`: tornar o prop `columns` funcional
- `columns={2}` → `grid-cols-1 sm:grid-cols-2 gap-5 md:gap-6`
  - Mobile: 1 coluna (CR §8)
  - Tablet/Desktop: 2 colunas lado a lado (CR §3, §5)
  - Espaçamento `gap-5 md:gap-6` — horizontal entre colunas e vertical entre linhas (CR §6)
- Default (`columns=4`) → manter exatamente o comportamento atual (`grid-cols-2 gap-4 md:gap-6`) — zero impacto em Catálogo, Favoritos, Relacionados e páginas de coleção (CR §10)

### Passo 2 — `FeaturedProducts.tsx`: aplicar 2 colunas em todas as seções da Home
- Passar `columns={2}` explicitamente nos três grids:
  - Mais vendidos (já possui)
  - Novidades (hoje usa default)
  - Ofertas (hoje usa default)
- Nenhuma outra alteração no arquivo

### Passo 3 — Imagens menores e proporcionais (CR §4)
- Manter `aspect-square` + `object-cover` (sem distorção, sem corte inadequado)
- A redução visual vem do grid de 2 colunas (~470px por card no desktop)
- Não tocar nos arquivos de imagem nem no `srcset` (não degradar qualidade real)
- Manter cards com todas as informações e ações atuais: imagem, nome, categoria, preço, botões, favoritos, carrinho, badges (CR §7)

## 3. Fora do escopo (não alterar)

- Hero, animação/3D (`HeroScene`, `Product3DSection`, Three.js, WebGL)
- Categorias, rotas, página de detalhes do produto, banco de dados
- Header, footer, cores, tipografia, navegação, animações existentes (CR §9)
- Outras páginas com grid de produtos (CR §10)

## 4. Verificação (QA)

1. `npm run build` (tsc -b + vite build) e `npm run lint` em `app/`
2. Teste visual: 320/375px → 1 coluna; 768px → 2 colunas; 1024–1920px → 2 colunas equilibradas
3. Conferir critérios de aceite do CR §11:
   - [ ] 2 colunas no desktop
   - [ ] Imagens visualmente menores
   - [ ] Produtos lado a lado
   - [ ] Proporções mantidas, sem deformação
   - [ ] Cards alinhados, espaçamento adequado
   - [ ] Responsivo, 1 coluna no mobile
   - [ ] Nenhuma informação/funcionalidade removida
   - [ ] Identidade visual preservada
   - [ ] 3D inalterado

## 5. Nota

O `plan/plano-imagens-2-colunas.md` já documentava decisões idênticas (grid `grid-cols-1 sm:grid-cols-2 gap-5 md:gap-6`), mas o código atual divergiu. Este CR reconcilia o código com essas decisões, restrito à Home.