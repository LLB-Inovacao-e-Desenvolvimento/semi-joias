# Plano de Ação — Todas as Imagens Pequenas em Grade de 2 Colunas

**Objetivo:** padronizar o catálogo em um layout editorial de **2 colunas** com cards compactos e uniformes, em todas as seções que exibem imagens de produto, mantendo a identidade visual existente.

## Decisões de design (visual profissional)

- Container global mais estreito: `max-w-[1200px]` → `max-w-[1040px]` → cards de ~470px em 2 colunas (compactos, sem cards gigantes).
- Grid de produtos padrão: **2 colunas** em `sm+` (1 coluna no mobile), com `gap-5 md:gap-6` consistente.
- Cards quadrados (imagem 1:1), textos e ações preservados.
- Seções da home: Mais Vendidos (2x2), Novidades (2x2), Ofertas (2 colunas), Categorias (2 colunas).
- Página de produto com galeria pequena (já 380px), carrinho/busca com miniaturas reduzidas (já feitos).

## Fases

### Fase 0 — Análise (concluída)
- [x] Inventário de todas as `<img>` do projeto (13 em 11 arquivos).
- [x] Grids atuais: `ProductGrid` (5 colunas desktop), `CategoriesSection` (3 colunas), seções da home herdando o grid padrão.
- [x] Contagem de produtos por seção (bestSellers: 7, novidades: 8, ofertas: a verificar).

### Fase 1 — Container e grid padrão
- [x] `src/index.css`: `container-lux` → `max-w-[1040px]`.
- [x] `ProductGrid.tsx`: grid padrão → `grid-cols-1 sm:grid-cols-2 gap-5 md:gap-6`.

### Fase 2 — Home (todas as seções de imagem em 2 colunas)
- [x] Mais Vendidos: `columns={2}` (já aplicado).
- [x] Novidades: 4 produtos (2x2) via grid padrão.
- [x] Ofertas: 2 colunas via grid padrão.
- [x] Categorias: `grid-cols-1 sm:grid-cols-2` (3 cartões → 2 + 1).

### Fase 3 — Demais telas com imagens
- [x] Catálogo, Favoritos, Novidades/Ofertas (páginas), Relacionados: herdam o grid padrão (2 colunas) — sem edição individual.
- [x] Página de produto: galeria pequena (380px) — manter.
- [x] QuickView, CartDrawer, CartPage, SearchOverlay: miniaturas reduzidas — manter (já feitos).

### Fase 4 — QA e deploy
- [x] `tsc -b` + `vite build` + lint.
- [x] Deploy Vercel + validação dos bundles (grid 2 colunas presente).
- [ ] Verificação visual: sem overflow, cards uniformes, 2 colunas em todas as seções.
- [ ] Instrução ao usuário: hard refresh (Ctrl+F5) ou aba anônima (cache do navegador).

## Critérios de aceitação
- Toda seção de imagens de produto exibe **2 colunas** (desktop) e **1 coluna** (mobile pequeno).
- Cards com largura equivalente e espaçamento consistente.
- Nenhum conteúdo, link ou ação removido.
- Nenhum redesign além do layout (tipografia, cores e identidade preservados).