# Plano de Rebuild Completo - Catalogo Premium Joias/Semi-Joias/Perfumes

> Base: docs/prd-joias.md + docs/adimim.md + Estado atual do projeto
> Objetivo: Rebuild completo, profissional, pronto para instalacao no PC do comprador

---

## ANALISE DO ESTADO ATUAL

### Ja Implementado (Reaproveitar)
- **Stack**: React 18 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion + Three.js/R3F
- **Arquitetura**: Zustand (stores) + React Router v7 + Componentes modulares
- **Paginas publicas**: Home, Catalogo, Categorias, Produto, Carrinho, Favoritos, Sobre, Contato, Politicas
- **Admin**: Dashboard, Produtos (CRUD), Categorias, Usuarios, Midia, Homepage, Promocoes, Estoque, Configuracoes
- **Auth**: Login (unificado admin/usuario), Cadastro, Perfil, Pedidos
- **3D**: Hero com anel 3D, Product3DModal, ProductScene
- **Sync**: BroadcastChannel + localStorage (parcial)
- **Stores**: app.ts (unificado), auth.ts, cart.ts, favorites.ts, finance.ts, theme.ts
- **UI Components**: Button, Badge, Skeleton, Toaster, ProductCard, ProductGrid, CartDrawer, etc.
- **BottomNav**: Navegacao mobile com 4 abas + menu Mais (BottomNav.tsx ja existe e funciona)
- **MobileMenu**: Menu hamburger funcional
- **BottomNav**: 4 abas (Inicio, Catalogo, Favoritos, Contato) + menu Mais com busca, novidades, ofertas, sobre, politicas, tema, carrinho
- **SearchOverlay**: Busca com autocomplete
- **CartDrawer**: Carrinho lateral com WhatsApp
- **QuickView**: Visualizacao rapida de produto
- **Product3DModal**: 3D lazy load

### Problemas Criticos Identificados
1. **Tema/Dark Mode**: Inicializacao confusa, tela preta na primeira carga, persistencia falha
2. **Sync Tempo Real**: Parcial - nao propaga para todas as paginas (ex: HomePage nao reage)
3. **AdminLoginPage**: Usa store antigo (useAdminStore) em vez do unificado (useAppStore)
4. **Imagens**: Sem otimizacao automatica, sem IndexedDB para blobs grandes
3. **SEO**: Faltando meta tags dinamicas, JSON-LD, Open Graph por produto
4. **Acessibilidade**: Falta ARIA, focus states, reduced-motion em varios componentes
4. **Testes**: Ausentes
5. **Instalacao**: Scripts manuais, sem one-click para o comprador

### NOVOS REQUISITOS DO USUARIO (CRITICOS)
1. **Imagens estilo Shopee**: Grid horizontal com scroll horizontal no mobile (como Shopee) - cards lado a lado com scroll horizontal no mobile, grid denso no desktop
2. **Botao flutuante de carrinho/catalogo no mobile**: Botao flutuante fixo (FAB) no canto inferior direito no mobile que abre carrinho/catalogo - DIFERENCIAL no lugar da navbar tradicional
3. **Cada detalhe importa**: Cada micro-interacao, hover, transicao, skeleton, empty state, toast, loading

---

## PLANO DE REBUILD - 5 FASES

---

## FASE 1 - FUNDACAO SOLIDA (Dias 1-2)

### 1.1 Configuracao & Build
- [ ] package.json: Scripts dev, build, preview, lint, typecheck, test
- [ ] tsconfig.json: Strict mode, path aliases @/*
- [ ] vite.config.ts: Aliases, chunk splitting (three.js lazy), PWA opcional (manifest, service worker)
- [ ] .env.example + setup-admin.mjs (Node ESM) - gera hash PBKDF2 (Web Crypto API)
- [ ] start.bat / start.sh - One-click: install -> build -> preview --host

### 1.2 Store Unificado & Sync Engine
- [ ] src/stores/app.ts - Unica fonte de verdade:
  // Produtos, Categorias, Homepage, Usuarios, Midia, Financeiro, Promocoes, Estoque, Configuracoes
  // Acoes: CRUD + broadcast('entity:action', payload)
- [ ] src/lib/sync.ts - BroadcastChannel + storage event (cross-tab, offline-first)
  - Debounce 50ms, last-write-wins via timestamp
  - Listeners reativos no store (subscribe/unsubscribe)
- [ ] src/lib/crypto.ts - Web Crypto API (PBKDF2 100k iteracoes, HMAC-SHA256 JWT)
- [ ] src/lib/image-utils.ts - Compressao client-side (WebP, max 1920px, 80% quality)

### 1.3 Tema & Inicializacao
- [ ] src/stores/theme.ts - Zustand sem persist (localStorage manual no main.tsx)
  - Default 'light', toggle sincroniza document.documentElement.classList
  - setTheme aplica imediatamente no DOM
- [ ] src/main.tsx - Antes do render:
  // Forca light na primeira visita, depois respeita localStorage
  if (!localStorage.getItem('joias-theme')) {
    localStorage.setItem('joias-theme', JSON.stringify({state:{theme:'light'}}))
  }
  const theme = JSON.parse(localStorage.getItem('joias-theme') || '{}').state?.theme || 'light'
  document.documentElement.classList.toggle('dark', theme === 'dark')
- [ ] src/index.css - Variaveis CSS para ambos temas, transicao suave

### 1.4 Rotas & Guards
- [ ] src/App.tsx - Rotas organizadas com Layout, AuthLayout, AdminLayout
- [ ] src/components/auth/ProtectedRoute.tsx - ProtectedRoute, AdminRoute, PublicOnlyRoute, AuthLayout

---

## FASE 2 - ADMIN COMPLETO (Dias 3-5)

### 2.1 AdminLayout & Dashboard
- [ ] src/components/admin/AdminLayout.tsx - Sidebar responsiva, header com busca global, notificacoes, theme toggle, user menu
- [ ] src/pages/admin/AdminDashboard.tsx - Cards metricas, grafico Recharts (lazy), ultimas atividades, acoes rapidas

### 2.2 Produtos (CRUD Avancado)
- [ ] src/pages/admin/AdminProducts.tsx - Tabela com busca, filtros, ordenacao, paginacao, bulk actions
- [ ] src/pages/admin/AdminProductForm.tsx - 7 Abas (Zod + React Hook Form):
  1. Basico: nome, slug, categoria, subcategoria, marca, descricoes, beneficios
  2. Precos: preco, preco promo, % desconto (auto), badge promo
  3. Estoque: quantidade, alerta baixo, SKU, peso, dimensoes
  4. Imagens: Upload multiplo (drag-drop), preview grid, reordenacao @dnd-kit, definir principal, alt text, compressao automatica -> IndexedDB (idb)
  5. Detalhes por Categoria (condicional): Joias, Semi-joias, Perfumes
  6. SEO: meta title, meta description, og:image
  7. Flags: ativo, destaque, novidade, best-seller, ordem exibicao
- [ ] Sync imediato: broadcast('products:changed', {action, product})

### 2.3 Categorias
- [ ] src/pages/admin/AdminCategories.tsx - Lista drag-drop (@dnd-kit/sortable), CRUD inline, subcategorias em accordion

### 2.4 Usuarios (Admin)
- [ ] src/pages/admin/AdminUsers.tsx - Tabela com busca/filtro, paginacao, acoes: ativar/desativar, excluir (proteger admin)

### 2.4 Midia (Biblioteca Centralizada)
- [ ] src/pages/admin/AdminMedia.tsx - Grid todas imagens, upload multiplo, filtro por uso, editar alt/tags, excluir nao usadas
- [ ] IndexedDB schema: MediaFile {id, blob, mime, width, height, size, dataUrl, alt, tags, usedBy[], createdAt}

### 2.5 Homepage Editor Visual
- [ ] src/pages/admin/AdminHomepage.tsx - Seccoes configuraveis (array ordenavel drag-drop):
  1. Hero: titulo, subtitulo, CTAs, imagem, 3D on/off
  2. Banners: imagem, link, ordem, ativo
  3. Categorias destaque: selecao + layout
  4. Produtos destaque: manual ou auto (featured:true)
  5. Mais vendidos, Novidades, Ofertas (auto por flags)
  6. Depoimentos, Beneficios, Redes Sociais, Newsletter, Institucional
- [ ] Persiste em homepage no store -> broadcast -> HomePage reconstrói dinamicamente

### 2.6 Promocoes & Estoque
- [ ] src/pages/admin/AdminPromotions.tsx - Cupons, promocoes programadas, badges automaticos
- [ ] src/pages/admin/AdminStock.tsx - Visao consolidada, entrada/saida/ajuste com historico, relatorios

### 2.6 Configuracoes
- [ ] src/pages/admin/AdminSettings.tsx - Abas: Loja, SEO, Admin (senha/2FA TOTP), Aparencia, Backup

---

## FASE 3 - LAYOUT SHOPEE + MOBILE FAB (Dias 6-8)

### 3.1 Layout Shopee Style - CRITICO
- [ ] **ProductGridShopee.tsx** - Novo componente grid estilo Shopee:
  - **Mobile**: Scroll horizontal (overflow-x-auto, snap-x, snap-mandatory) - cards lado a lado (min-w-[280px])
  - **Desktop**: Grid denso (4-5 colunas) com hover elevation
  - Snap points: snap-x snap-mandatory snap-start
  - Scrollbar oculta ou customizada dourada
  - Scroll snap align: center
  - Indicador visual de scroll (setas ou fade gradient nas laterais)
- [ ] **ProductCardShopee.tsx** - Card otimizado para grid Shopee:
  - Aspect ratio fixo (1:1 ou 3:4)
  - Imagem + badge + preco + nome + rating + botao carrinho compacto
  - Hover: image zoom + elevate + show quick actions
  - Touch: swipe para proximo, tap para abrir
- [ ] Atualizar **ProductGrid.tsx** para usar ProductGridShopee
- [ ] **HomePage.tsx** - Seccoes com ProductGridShopee (Mais vendidos, Novidades, Ofertas)

### 3.2 Botao Flutuante Carrinho/Catalogo (FAB) - DIFERENCIAL MOVEL
- [ ] **FloatingCartButton.tsx** - Botao flutuante fixo (FAB) no mobile:
  - Posicionado: bottom-24 right-4 (acima do BottomNav)
  - Circular, dourado, sombra elevada, pulse animation
  - Badge contador de itens
  - Click: abre CartDrawer
  - Long press: abre CatalogPage (ou menu rapido)
  - Animacao: slide-up + scale na entrada, pulse sutil continuo
  - Oculto no desktop (usa header)
  - Z-index: 50 (acima do BottomNav)
- [ ] Integrar no Layout.tsx (apenas mobile)

### 3.2 Auth & Perfil
- [ ] src/pages/LoginPage.tsx - Email/senha, detecta admin, show/hide password, validacao, toast
- [ ] src/pages/RegisterPage.tsx - Nome, email, senha (validacao forte), medidor de forca, termos
- [ ] src/pages/ProfilePage.tsx - Abas: Perfil, Seguranca, Enderecos (CRUD com CEP/estados), Preferencias

### 3.3 Pedidos
- [ ] src/pages/OrdersPage.tsx - Lista com filtros por status, detalhes modal (timeline, itens, resumo, rastreamento, recompra)

### 3.3 Páginas Publicas (Refino Shopee Style)
- [ ] src/pages/HomePage.tsx - Hero (3D condicional), Banners, Seccoes com ProductGridShopee
- [ ] src/pages/CatalogPage.tsx - Filtros laterais/drawer, ordenacao, busca, **ProductGridShopee**, skeleton
- [ ] src/pages/CategoryPage.tsx - Filtro pre-selecionado por categoria + ProductGridShopee
- [ ] src/pages/ProductPage.tsx - Galeria (zoom, thumbnails, swipe, fullscreen), info direita, abas, 3D button
- [ ] src/components/product/Product3DModal.tsx - Lazy load Three.js, modelo procedural por subcategoria

### 3.3 Componentes Compartilhados (Refino)
- [ ] src/components/layout/Header.tsx - Manter, garantir que FAB nao conflite
- [ ] src/components/layout/Footer.tsx - Completo
- [ ] src/components/cart/CartDrawer.tsx - Lateral, qty, subtotal, desconto, total, WhatsApp checkout
- [ ] src/components/product/QuickView.tsx - Modal rapido com gallery, add cart
- [ ] src/components/ui/* - Button, Badge, Skeleton, Toaster, SectionTitle, Input, Select, Modal, Dropdown, Tabs, Accordion

---

## FASE 4 - SYNC, SEO, ACESSIBILIDADE & POLIMENTO (Dias 9-10)

### 4.1 Sync Tempo Real Completo
- [ ] Hook useSync(key, selector) em todas as paginas que consomem store
- [ ] Invalidação cache imagens: key versionada media:v2: + ?v=
- [ ] Testes cross-tab: admin + usuario abertos -> alterar preco/imagem/categoria -> instantaneo

### 4.2 SEO Completo
- [ ] src/hooks/usePageMeta.ts - Meta tags dinamicas por rota
- [ ] JSON-LD Product em ProductPage (name, price, image, sku, availability, rating)
- [ ] Sitemap.xml geracao no build (script generate-sitemap.mjs)
- [ ] Robots.txt

### 4.3 Acessibilidade (WCAG 2.2 AA)
- [ ] Audit completo: contraste, alt text, keyboard nav, focus-visible, ARIA, live regions
- [ ] prefers-reduced-motion - desabilita animacoes Framer Motion, Three.js autoRotate
- [ ] Skip links, landmarks, heading hierarchy

### 4.3 Performance & 3D
- [ ] Code splitting: three.js chunk separado (lazy load so quando abre Product3DModal)
- [ ] Imagens: srcset/sizes em todos <img>, WebP/AVIF, lazy loading, blur-up placeholder
- [ ] Three.js: dpr clamp [1, 1.75], shadows off em mobile, prefers-reduced-motion -> static
- [ ] Bundle analysis: vite-bundle-analyzer no build

### 4.4 Polimento Visual (Emil Kowalski / High-End Design)
- [ ] Microinteracoes: hover cards (image swap + elevate), favicon animado, cursor discreto desktop
- [ ] Transicoes pagina: Framer Motion AnimatePresence fade+slide 300ms
- [ ] Skeleton loading em todas listas/grids (Shopee skeleton)
- [ ] Toast system: success/error/warning/info, auto-dismiss, accessible
- [ ] Empty states ilustrados (carrinho vazio, sem resultados, sem favoritos)
- [ ] **Skeleton Shopee style**: cards cinza animados (shimmer) no grid horizontal

---

## FASE 5 - INSTALACAO, DOCS & ENTREGA (Dia 11)

### 5.1 Preparacao para PC do Comprador
- [ ] Estrutura de distribuicao:
  joias-app/
  ├── .env.example
  ├── setup-admin.mjs
  ├── start.bat / start.sh
  ├── dist/
  ├── README-INSTALACAO.md
  ├── docs/
  │   ├── ADMIN-MANUAL.md
  │   └── USER-MANUAL.md
  └── package.json
- [ ] setup-admin.mjs - Pergunta email/senha (ou gera segura), cria .env com hash PBKDF2
- [ ] start.bat / start.sh - npm ci -> setup-admin (se .env nao existe) -> build -> preview --host --port 3000 + abre navegador

### 5.2 Documentacao
- [ ] README-INSTALACAO.md - Requisitos (Node 18+), passo a passo, backup/restore, troubleshooting
- [ ] docs/ADMIN-MANUAL.md - Guia completo do painel (prints, fluxos)
- [ ] CHANGELOG.md - Versionamento semantico

### 5.3 Qualidade Final
- [ ] npm run lint (oxlint) - 0 errors
- [ ] npm run typecheck (tsc --noEmit) - 0 errors
- [ ] npm run build - 0 warnings novos
- [ ] Testes manuais: 320px, 375px, 768px, 1024px, 1440px, 1920px + admin mobile
- [ ] Lighthouse: Performance > 85, Accessibility > 95, Best Practices > 90, SEO > 90
- [ ] Cross-tab sync test: admin + usuario -> alterar preco/imagem/categoria -> instantaneo

---

## ENTREGÁVEIS FINAIS

| Arquivo/Pasta | Descricao |
|---------------|-----------|
| app/ | Codigo fonte completo (src, public, config) |
| dist/ | Build de producao (gerado no start) |
| .env.example | Template de configuracao |
| setup-admin.mjs | Script de primeira configuracao (gera credenciais seguras) |
| start.bat / start.sh | Inicializacao one-click |
| README-INSTALACAO.md | Guia completo para o comprador |
| docs/ADMIN-MANUAL.md | Manual do administrador |
| docs/USER-MANUAL.md | Manual do usuario (opcional) |
| CHANGELOG.md | Historico de versoes |

---

## DECISOES TECNICAS PENDENTES (Confirmar)

| # | Decisao | Opcoes | Recomendacao |
|---|---------|--------|--------------|
| 1 | Hash senha | bcryptjs vs Web Crypto API | Web Crypto (zero deps, nativo) |
| 2 | Imagens grandes | Base64 localStorage vs IndexedDB (idb) | IndexedDB (sem limite 5MB) |
| 3 | Drag-drop | @dnd-kit (4kb gz) vs HTML5 nativo | @dnd-kit (acessivel, touch) |
| 4 | Compressao img | browser-image-compression vs Canvas manual | browser-image-compression (robusto) |
| 5 | Graficos | Recharts (12kb) vs Chart.js vs SVG manual | Recharts (React-native, lazy) |
| 6 | Forms | Zod + RHF vs Zod manual | Zod + RHF (DX superior) |
| 7 | Rich text | Quill/TipTap vs Textarea + Markdown | Textarea + Markdown (leve) |
| 8 | Backup | JSON export vs IDB dump | JSON (simples, portavel) |
| 9 | 3D produtos | Modelos procedurais vs GLTF externos | Procedurais (zero assets, leve) |

---

## CRONOGRAMA ESTIMADO

| Fase | Dias | Entregavel Principal |
|------|------|---------------------|
| 1. Fundacao | 2 | Auth, Store unificado, Sync, Tema, Rotas |
| 2. Admin | 3 | Dashboard + 8 modulos admin completos |
| 3. Shopee Layout + Mobile FAB | 3 | ProductGridShopee, FAB, Auth, Perfil, Home, Catalogo, Produto |
| 4. Sync/SEO/A11y/Polimento | 2 | Sync total, SEO, Acessibilidade, Performance, Visual |
| 5. Instalacao/Docs | 1 | Scripts one-click, README, Manuais, QA final |
| TOTAL | ~11 dias | Sistema completo pronto |

---

## CRITÉRIOS DE ACEITACAO (Definition of Done)

- [ ] npm run build + npm run lint + npm run typecheck = 0 errors
- [ ] Servidor start.bat/start.sh roda one-click, abre browser em http://localhost:3000/login
- [ ] Login admin (admin@joias.com / senha gerada) -> redireciona /admin
- [ ] Cadastro usuario -> login -> /minha-conta funciona
- [ ] Admin cria produto com imagens -> aparece instantaneo no catalogo (sem reload)
- [ ] Admin reordena categorias -> menu atualiza instantaneo
- [ ] Admin edita homepage -> homepage usuario atualiza sem reload
- [ ] Admin cria promocao -> badge aparece no produto usuario
- [ ] Admin ajusta estoque -> status (baixo/sem) atualiza no card
- [ ] Dark/Light toggle funciona e persiste
- [ ] 3D so no Hero (configuravel no admin)
- [ ] SEO: meta tags dinamicas, JSON-LD, sitemap.xml
- [ ] Acessibilidade: keyboard nav, focus, ARIA, reduced-motion
- [ ] Build dist/ + start.bat funciona em maquina limpa (Node 18+)
- [ ] Lighthouse scores: Perf>85, A11y>95, BP>90, SEO>90
- [ ] **Mobile: Grid Shopee horizontal scroll funciona perfeitamente**
- [ ] **Mobile: FAB carrinho flutuante funciona e nao conflita com BottomNav**
- [ ] **Tema light-first: primeira carga sem tela preta**

---

## PROXIMOS PASSOS

1. Aprovacao deste plano (ou ajustes)
2. Confirmacao das 9 decisoes tecnicas pendentes
3. Inicio da Fase 1 - Fundacao

---

Nota: Este plano preserva todo codigo bem implementado do projeto atual (componentes, 3D, stores, UI, BottomNav, MobileMenu, CartDrawer, QuickView, Product3DModal) e apenas refatora/reorganiza o que tem bugs (tema, sync, auth admin) + adiciona o **Layout Shopee (grid horizontal)** e **FAB Carrinho flutuante**.
