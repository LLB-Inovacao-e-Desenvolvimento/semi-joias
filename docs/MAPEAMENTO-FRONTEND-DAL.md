# Mapeamento do Frontend para Introdução de Camada de Acesso a Dados

**Projeto:** Semi-Joias (catálogo de joias / semi-joias / perfumes) — React + Vite
**Data:** 2026-09-26
**Escopo:** investigação de arquitetura, somente leitura
**Natureza:** NENHUM arquivo foi alterado. Nenhuma dependência foi instalada. Nenhum backend foi criado.

**Arquitetura alvo decidida provisoriamente:**
`React/Vite → camada de acesso a dados → API/backend → banco de dados/storage`, com aplicação **hospedada** e requisito de **sincronização em tempo real** (alterações do admin chegam aos clientes sem depender de armazenamento local como fonte de verdade).

---

## Legenda de classificação

| Marca | Significado |
|---|---|
| **CONFIRMADO** | Verificado por leitura direta do código-fonte |
| **PROVÁVEL** | Mecanismo confirmado; ocorrência ou impacto depende de condição não observada |
| **HIPÓTESE** | Plausível, sem evidência direta no repositório |
| **DESCONHECIDO** | Requer informação do proprietário do projeto |

> **Nota sobre método:** `node_modules/` não existe neste ambiente, portanto o app não pôde ser executado. Todos os achados derivam de leitura estática dos 98 arquivos `.ts`/`.tsx` em `app/src`. Conclusões de runtime estão marcadas como PROVÁVEL quando dependem de execução.

---

# 1. MAPA DA ARQUITETURA ATUAL

## 1.1 Contagem e estrutura — CONFIRMADO

| Métrica | Valor |
|---|---|
| Arquivos `.ts`/`.tsx` em `src/` | 98 |
| Stores Zustand | 12 (9 vivos, 3 órfãos) |
| Fontes de dados estáticas | 4 módulos (`data/products.ts`, `data/images.ts`, `config/navigation.ts`, `config/store.ts`) |
| Páginas administrativas | 11 |
| Chamadas de rede em `src/` | **0** (`fetch`, `axios`, `XMLHttpRequest` — nenhum match) |
| Arquivos com `@ts-nocheck` | 11 |
| Testes automatizados | 0 |

## 1.2 Cadeia de inicialização — CONFIRMADO

```
src/main.tsx:8-16
  StrictMode
    BrowserRouter
      SyncProvider            ← src/components/providers/SyncProvider.tsx
        └─ useSync()          ← src/hooks/useSync.ts  (9 subscriptions)
        └─ visibilitychange → requestFullSync()
        App                   ← src/App.tsx  (todas as rotas)
```

## 1.3 Camadas de dados hoje — CONFIRMADO

```
┌──────────────────── COMPONENTES (38 TSX) ────────────────────┐
│  Lê de 3 lugares diferentes, sem camada intermediária:       │
│    (A) useAppStore()      → estado mutável, persistido       │
│    (B) data/products.ts   → array estático de 18 produtos    │
│    (C) config/store.ts    → objeto estático de configuração  │
└───────────────┬───────────────────────┬──────────────────────┘
                │                       │
      ┌─────────▼──────────┐   ┌────────▼──────────────────┐
      │ useAppStore        │   │ módulos estáticos         │
      │ (Zustand+persist)  │   │ (nunca mutam em runtime)  │
      │ 9 fatias de negócio│   └───────────────────────────┘
      └─────────┬──────────┘
                │ broadcast() / subscribe()
      ┌─────────▼──────────────────────────────────┐
      │ lib/sync.ts                                 │
      │  BroadcastChannel('joias-sync')             │
      │  + localStorage.setItem('joias-<type>')     │
      │  + listener de evento 'storage'             │
      └─────────┬──────────────────────────────────┘
                │
      ┌─────────▼──────────┐
      │ localStorage       │  ← única fronteira de I/O
      │  'joias-app'       │    (≈5 MB, sem tratamento de quota)
      └────────────────────┘
```

**Não existe camada de acesso a dados.** O componente chama `useAppStore()` ou importa um constante. Não há contrato, não há adapter, não há forma de trocar a origem dos dados sem tocar em componente. Esta é a lacuna central que a Seção 10 propõe fechar.

## 1.4 Implicação para a arquitetura alvo — CONFIRMADO

O requisito "alterações do admin chegam aos clientes" **não é atendível no modelo atual por construção**, antes de qualquer bug:

- `BroadcastChannel` e o evento `storage` são delimitados por *origin + perfil do navegador + processo*. Um admin no desktop e um cliente no celular, em máquinas distintas, não compartilham nenhum desses mecanismos.
- Mesmo no mesmo navegador, a sincronização está quebrada — ver Seção 4.3.

---

# 2. FONTES DE VERDADE

Legenda: **(A)** `useAppStore` · **(B)** `data/products.ts` · **(C)** `config/navigation.ts` · **(D)** `config/store.ts` · **(L)** `localStorage`

| Entidade | Fonte atual | Leitura | Escrita | Persistência | Problema |
|---|---|---|---|---|---|
| **Produto** (conteúdo) | **(A)** + **(B)** — duas | `CatalogPage:90`, `CollectionsPages:9,39`, `FavoritesPage:12`, `CategoriesSection:10`, `FeaturedProducts:8`, `AdminProductsPage:18`, `AdminProductFormPage:101`, `AdminMediaPage:17`, `AdminPromotionsPage:50`, `AdminStockPage:26`, `AdminDashboardPage:18`, `AdminLayout:30` | `AdminProductFormPage:247,250`, `AdminProductsPage:113,116,119,122,133,159`, `AdminStockPage:86` | **(L)** `joias-app` (via `partialize`, `app.ts:646`) | **Split-brain.** `ProductPage:70` usa **(B)** para o produto principal e **(A)** em `:105` para os relacionados — a mesma tela mistura as duas fontes. `SearchOverlay:5,35,57` é 100% **(B)**. Preço/estoque editados no admin não afetam a página de produto nem a busca |
| **Produto** (IDs) | `data/products.ts` usa `p001`…; `generateId` (`app.ts:194`) usa base36 de `Date.now()` | idem | `app.ts:284` | — | Dois namespaces de ID coexistem sem regra. **PROVÁVEL**: colisão só sob criação em massa |
| **Categoria** | **(A)** + **(C)** — duas | **(C)**: `CategoriesSection:4,21`, `CatalogPage:6,183,209`, `SearchOverlay:6,68` · **(A)**: `AdminCategoriesPage:40` | `AdminCategoriesPage:108,118,136` | **(L)** `joias-app` | **CRUD inerte.** `categories` no store é editado e **nenhum componente do storefront o lê**. Criar categoria no admin não gera rota, não aparece no menu, não aparece na home. `Header:5` e `MobileMenu:5` usam `NAV_LINKS` (**C**), também estático |
| **Subcategoria** | **(A)** + **(C)** — duas | **(C)**: `CatalogPage:6`, `SearchOverlay:6,68` | `AdminCategoriesPage` (`addSubcategory`/`updateSubcategory`/`deleteSubcategory`) | **(L)** `joias-app` | Idem. Filtros do catálogo usam nomes estáticos; o admin edita outras |
| **Configuração da loja** | **(A)** + **(D)** — duas | **(D)** em **15 arquivos**: `Header:6`, `Footer:3`, `Hero:4`, `PromoBar:1`, `BottomNav:8`, `Layout:11`, `CartPage:6`, `CartDrawer:7`, `HomePage:12`, `ProductPage:28`, `AboutPage:3`, `ContactPage:4`, `AdminQRCodePage:4`, `whatsapp.ts:1` · **(A)**: `AdminSettingsPage:14`, `AdminLayout:30`, `ProfilePage:49` | `AdminSettingsPage:67,117,173`, `AdminProductFormPage:471` | **(D)** é constante de build; **(A)** em **(L)** | **CRUD inerte.** 14 componentes do storefront nunca leem `storeConfig`. Editar nome/WhatsApp/endereço no painel **não muda a loja**. `HAS_WHATSAPP` (`Layout:30`) deriva da constante, não do estado |
| **Homepage** | **(A)** apenas | `AdminHomepagePage:45` **(escrita e leitura)** · `HomePage:14-35` **não lê** | `AdminHomepagePage:59,78,90,117,136,186-210` | **(L)** `joias-app` | **Editor 100% inerte.** `HomePage` renderiza uma lista fixa de componentes (`Hero`, `CategoriesSection`, `FeaturedProducts`, `RecentlyViewed`, `BenefitsSection`, `TestimonialsSection`, `AboutSection`) e ignora `homepage.sections`, `homepage.hero` e `homepage.banners`. Banners não são renderizados em lugar nenhum |
| **Usuário** | **(A)** apenas | `AdminUsersPage:14`, `ProfilePage:49`, `AdminSettingsPage:14,150`, `ProtectedRoute:6,29,44,54,71`, `LoginPage:13`, `RegisterPage:13`, `AdminLoginPage:13`, `OrdersPage:103` | `RegisterPage`→`registerAndLogin`, `LoginPage`→`loginUser`/`loginAdmin`, `AdminUsersPage`→`updateUser`/`deleteUser`, `ProfilePage`→`updateUser` | **(L)** `joias-app` (`users`, `app.ts:649`) **e** `(L)` `joias-auth-user` (`app.ts:445`, `LoginPage:60`, `RegisterPage:58`) — **duplicado** | `passwordHash` de todos os usuários em `localStorage` em claro. Sem fronteira de usuário: o "cadastro" só existe no navegador onde foi feito. `onRehydrateStorage:669-673` reinsere os 2 admins default |
| **Sessão** | **(L)** apenas | `ProtectedRoute:11-12,57-58,74-75` | `app.ts:444`, `LoginPage:59`, `RegisterPage:58`; remoção em `AdminLayout:46-47`, `ProfilePage:179-180` | **(L)** `joias-auth-token` | Token = `generateId('tk_')` = `Date.now()` + random. Sem issuer, expiração, revogação ou verificação. `ProtectedRoute:16,62,79` reidrata `isAdmin` a partir de `user.role` vindo do `localStorage` → **bypass trivial** |
| **Estoque** | **(A)** apenas, como `product.stock` | `AdminStockPage:26`, `AdminProductsPage:18`, `AdminDashboardPage:18`, `AdminLayout:30` | `AdminStockPage:86` (`updateProduct(id,{stock:newStock})`) | **(L)** `joias-app` | Sem transação, sem reserva, sem concorrência. Cliente pode editar o próprio estoque pelo console. `lowStockThreshold` lido do nível errado do estado (`AdminStockPage:26`, `AdminProductsPage:19`, `AdminProductFormPage:102`) — o campo só existe em `storeConfig.lowStockThreshold` (`app.ts:140,615`) → sempre `undefined` → cai no fallback `5`. Mascarado por `@ts-nocheck` |
| **Movimentação de estoque** | **(A)** apenas | `AdminStockPage:26` | `AdminStockPage:87` | **(L)** `joias-app` | Ledger sem transação e sem vínculo obrigatório com o ajuste de `product.stock` — as duas escritas (`updateProduct` e `addStockMovement`) são separadas e podem divergir |
| **Imagem / mídia** | **(A)** apenas, `MediaFile.dataUrl` | `AdminMediaPage:17`, `AdminSettingsPage:174-180` | `AdminMediaPage:86` (`addMedia`), `AdminProductFormPage:247` (imagens do produto), `AdminHomepagePage:136`, `AdminCategoriesPage:92` | **(L)** `joias-app` (`media`, `app.ts:650`) | Binários como base64 dentro do blob JSON de `localStorage`. `compressImage` (`lib/image-utils.ts:78-88`) gera WebP 1920px q0.8. **PROVÁVEL**: `QuotaExceededError` sem tratamento (`app.ts:288,300,…`); sem `try/catch` no middleware `persist` |
| **Pedido** | **Não existe** | `OrdersPage:103-109` — `MOCK_ORDERS` (`:51`, array hardcoded) | **nenhuma** | **nenhuma** | `/meus-pedidos` exibe 4 pedidos fictícios. `CartPage:19-21` só abre WhatsApp. `App.tsx:69` rota existe, entidade não. `OrdersPage:393` monta `https://wa.me/${auth.user?.email}` — usa **e-mail como número de telefone** |
| **Cupom / Promoção** | **(A)** apenas | `AdminPromotionsPage:50` | `AdminPromotionsPage:114`, `updatePromotion`, `deletePromotion` | **(L)** `joias-app` | `usedCount` (`app.ts:112`, inicializado em `:593`) é contador que **nunca é incrementado** por nenhum código. Nenhum consumidor no storefront — `promotions` não é lido por `CartPage` nem por `CatalogPage`. Cupom não é aplicado no checkout porque o checkout não existe |
| **Avaliação** | Store dedicado **(L)** | `ProductPage:80` (`averageFor`) | `ReviewsSection` | **(L)** `joias-reviews` (`reviews.ts:49`) | Não é referenciada por `useAppStore` nem por API. Chave de persistência **não** segue o prefixo `joias-app`; funciona isoladamente |
| **Notificação de reposição** | **(L)** crua | `ProductPage:136` | `ProductPage:139` | **(L)** `joias-notify-requests` | Escrita direta no `localStorage` de dentro de um componente de página, sem store |
| **Busca recente** | **(L)** crua | `SearchOverlay:32,78` | `SearchOverlay:81` | **(L)** `joias-recent-searches` | Idem |
| **Carrinho** | Store dedicado **(L)** | `CartPage:14`, `CartDrawer`, `ProductPage:78` | `addItem`/`updateQuantity`/`removeItem` | **(L)** `joias-cart` | Correto. Guarda o `Product` **inteiro** dentro do item (`types:92`) → snapshot de preço/nome desatualizado quando o admin altera o produto |
| **Favoritos** | Store dedicado **(L)** | `FavoritesPage:12`, `ProductPage:79`, `CatalogPage:34` | idem | **(L)** `joias-favorites` | Correto |
| **Vistos recentemente** | Store dedicado **(L)** | `RecentlyViewed`, `ProductPage:81` | `trackRecent` | **(L)** `joias-recent-products` | Correto |
| **Tema** | Store dedicado **(L)**, duplo | `theme.ts` + `useAppStore().ui.theme` | `setTheme` (`app.ts:621`) | **(L)** `joias-theme` **e** `joias-app.ui.theme` | Duas fontes para a mesma preferência. `AdminLayout:30` lê `ui`; `theme.ts` é store separado |

## 2.1 Fontes de verdade divididas — resumo

**7 de 9 entidades de negócio estão divididas ou não existem:**

| # | Entidade | Status | Classe |
|---|---|---|---|
| 1 | Produto | 2 fontes, com mistura **dentro da mesma tela** (`ProductPage:70` vs `:105`) | CONFIRMADO |
| 2 | Categoria | 2 fontes; CRUD do admin inerte | CONFIRMADO |
| 3 | Subcategoria | 2 fontes; CRUD do admin inerte | CONFIRMADO |
| 4 | Config. da loja | 2 fontes; 14 consumidores no static | CONFIRMADO |
| 5 | Homepage | 1 fonte, mas consumidor inexistente | CONFIRMADO |
| 6 | Estoque | 1 fonte sem autoridade | CONFIRMADO |
| 7 | Pedido | fonte inexistente | CONFIRMADO |
| — | Usuário, Imagem, Cupom | 1 fonte cada, mas sem autoridade server-side | CONFIRMADO |

---

# 3. STORES

## 3.1 Stores vivos (9)

### `useAppStore` — `src/stores/app.ts` (708 linhas, `@ts-nocheck` nas linhas 1 e 2)
- **Responsabilidade:** 9 fatias de negócio (`products`, `categories`, `homepage`, `users`, `media`, `finance`, `promotions`, `stockMovements`, `storeConfig`) + `auth` + `ui`.
- **Dados:** todo o domínio de negócio do projeto.
- **Persistência:** `persist` + `createJSONStorage(() => localStorage)`, chave `joias-app` (`:643`). `partialize` (`:645-656`) grava 11 chaves — **exclui `auth`, `lastSync` e todas as ações**. Inclui `users` com `passwordHash`.
- **Dependências:** `@/data/products`, `@/config/navigation`, `@/config/store`, `@/lib/sync`, `@/lib/crypto`.
- **Consumidores:** 24 arquivos.
- **Problemas:** (i) 2× `@ts-nocheck` indica merge mal resolvido; (ii) 7 subscribers de sync com `set` fora de escopo (Seção 4.3); (iii) 2 admins default com hash no código (`:203-226`); (iv) `users` persistido com hash; (v) `auth` não persistido mas reidratado do `localStorage` por 3 componentes diferentes; (vi) sem `schemaVersion`; (vii) sem tratamento de quota; (viii) `get` declarado em `:707` só para uso nos subscribers.

### `useCartStore` — `src/stores/cart.ts`
- **Responsabilidade:** itens, quantidades, subtotal, cupom aplicado.
- **Dados:** `CartItem[]` com o `Product` **completo** embutido.
- **Persistência:** `joias-cart` (`:60`).
- **Consumidores:** `CartPage`, `CartDrawer`, `ProductPage`, `Header`, `BottomNav`.
- **Problemas:** sem invalidação por mudança de preço/estoque no admin; local e correto por natureza.

### `useFavoritesStore` — `src/stores/favorites.ts`
- **Responsabilidade:** conjunto de IDs favoritos.
- **Persistência:** `joias-favorites` (`:25`). **Dados:** só IDs — bom padrão.
- **Consumidores:** `FavoritesPage`, `ProductPage`, `CatalogPage`, `SearchOverlay`.
- **Problemas:** nenhum. Candidato natural a sync opcional por usuário.

### `useRecentStore` — `src/stores/recent.ts`
- **Responsabilidade:** histórico de produtos vistos.
- **Persistência:** `joias-recent-products` (`:18`).
- **Consumidores:** `RecentlyViewed`, `ProductPage:81`.
- **Problemas:** guardados só IDs; `SearchOverlay:35` reidrata contra `PRODUCTS` estáticos → itens podem sumir se o produto sair do array estático.

### `useThemeStore` — `src/stores/theme.ts`
- **Responsabilidade:** tema claro/escuro.
- **Persistência:** `joias-theme` (`:11`), escrita manual em `:15,28`.
- **Problemas:** **duplica** `useAppStore().ui.theme` (`app.ts:278,621`) — duas fontes para a mesma preferência.

### `useReviewsStore` — `src/stores/reviews.ts`
- **Responsabilidade:** avaliações por produto.
- **Persistência:** `joias-reviews` (`:49`), store próprio, fora de `joias-app`.
- **Consumidores:** `ProductPage:80`, `ReviewsSection`.
- **Problemas:** se precisar de moderação, precisa de servidor. Não sincroniza.

### `useToastStore` — `src/stores/toast.ts`
- **Responsabilidade:** notificações efêmeras.
- **Persistência:** nenhuma (em memória).
- **Problemas:** nenhum. Não deve ganhar API.

### `useQuickViewStore` — `src/stores/quickView.ts`
- **Responsabilidade:** modal de pré-visualização.
- **Persistência:** nenhuma.
- **Problemas:** nenhum.

### `useProduct3DStore` — `src/stores/product3d.ts`
- **Responsabilidade:** estado do visualizador 3D.
- **Persistência:** nenhuma.
- **Problemas:** nenhum.

## 3.2 Stores órfãos (3) — CONFIRMADO por grafo de importações

### `useAuthStore` — `src/stores/auth.ts` (141 linhas)
Sem nenhum importador. Auth paralelo com `localStorage['joias-users']` (`:22`), sessão em `joias-user-session`/`joias-user-id` (`:68-69,88-89,105-106`) e **hash djb2 de 32 bits** (`:24`, algoritmo `((hash<<5)-hash)+char`) — colisão trivial, inadequado para credencial. Store `joias-auth` (`:130`).

### `useAdminStore` — `src/stores/admin.ts` (170 linhas)
Sem nenhum importador. Auth admin paralelo, `joias-admin-credentials` (`:6`), `joias-admin-session` (`:7`), `DEFAULT_CREDENTIALS = admin@gmail.com / 123admin` hardcoded (`:91,98`). **Ressalva:** a chave `joias-admin-credentials` é lida pelo código **vivo** em `app.ts:484` e `AdminSettingsPage:94,113` — remover o arquivo não remove a chave.

### `useFinanceStore` — `src/stores/finance.ts` (103 linhas)
Sem nenhum importador. Financeiro duplicado; a versão em uso está em `app.ts:559-590`. Persistência `joias-finance` (`:97`).

## 3.3 Arquivos órfãos adicionais — CONFIRMADO (revisado na FASE 0)

| Arquivo | Evidência |
|---|---|
| `src/pages/AdminLoginPage.tsx` | Não está em `App.tsx`; usa `useAdminStore` (morto) |
| `lib/crypto.ts:31-73` | `signJWT`/`verifyJWT` — nenhum consumidor |

> **CORREÇÃO NA FASE 0 (2026-09-26).** A versão anterior deste documento listava
> `src/components/three/ProductScene.tsx` e `src/components/three/HeroScene.tsx`
> como órfãos. **Errado.** Ambos são alcançáveis:
>
> - `Product3DSection.tsx:24` — `lazy(() => import('./ProductScene'))`, renderizado em `:144`
> - `GoldRing3D.tsx:4` — `lazy(() => import('./HeroScene'))`, renderizado em `:14`
> - `GoldRing3D` é importado por `Hero.tsx:6`; `Hero` por `HomePage.tsx:1`
>
> A causa do erro de método: a análise original procurou apenas `import { X } from`.
> Uma varredura completa por `lazy(` / `import(` em `src/` encontrou exatamente 3
> imports dinâmicos — `SyncProvider.tsx:12`, `GoldRing3D.tsx:4`, `Product3DSection.tsx:24`.
> Confirmado empiricamente: o build da FASE 0 emitiu os chunks `HeroScene` e `ProductScene`.
>
> **Contagem corrigida: 94 de 98 arquivos alcançáveis, 4 órfãos.**

## 3.4 Duplicação de hash de senha — CONFIRMADO

Três implementações convivem: `stores/auth.ts:24` (djb2, 32 bits), `stores/admin.ts:38` (djb2, idêntico), `stores/app.ts` via `lib/crypto.ts` (PBKDF2-SHA256/100k). Duas das três são inadequadas para credencial.

---

# 4. SINCRONIZAÇÃO

## 4.1 Mecanismo — CONFIRMADO

`src/lib/sync.ts`, 92 linhas. Duas rotas de entrega, uma de emissão:

```
EMISSÃO — broadcast(type, payload)                    [sync.ts:61-71]
  ├─ (a) getChannel().postMessage(msg)                [sync.ts:69]
  └─ (b) localStorage.setItem('joias-'+type, payload)  [sync.ts:70]

ENTREGA — dois caminhos, MESMOS callbacks
  ├─ (a) channel.onmessage → ignora se sourceTabId===tabId
  │        → listeners.get(type).forEach(cb => cb(payload))   [sync.ts:30-37]
  └─ (b) window 'storage' → filtra prefixo 'joias-' e storageArea
           → listeners.get(type).forEach(cb => cb(payload))   [sync.ts:47-58]
           → envolvido em try/catch                             [sync.ts:53-56]
```

## 4.2 Duplicação de entrega — CONFIRMADO

`broadcast()` faz **(a) e (b)**. Como o evento `storage` dispara nos **mesmos** `listeners` registrados em (a), todo evento chega **duas vezes** para o mesmo callback:

```
aba A: addProduct() → broadcast('products:changed')
   ├─ postMessage  ─────────────────► aba B: forEach → handler
   └─ setItem      ─► event storage ─► aba B: forEach → handler   ← 2ª entrega
```

Mitigação existente: `useSync.ts:13`, `:99`, `:118`, `:135`, `:157` verificam duplicidade por ID antes de inserir. **`app.ts:676` não verifica** — `products: [...state.products, product]`.

## 4.3 Falha crítica: `set` fora de escopo nos subscribers de `app.ts` — CONFIRMADO (análise estática)

`app.ts:642-703` — as subscriptions vivem em `onRehydrateStorage`, que é uma propriedade do **segundo argumento** de `persist(...)`, isto é, fora do escopo de `(set, get) => ({...})` (`:266`):

```ts
persist(
  (set, get) => ({ ...ações... }),      // ← set/get são parâmetros LOCAIS
  { onRehydrateStorage: () => (state) => {
      subscribe('products:changed', (payload) => {
        if (action === 'add' && product) {
          set(state => ({ products: [...state.products, product] }))   // app.ts:677
```

O identificador `set` em `:677, :679, :681, :685, :688, :691, :694, :697, :700` é **livre**. No escopo do módulo existe apenas `const get = useAppStore.getState` (`:707`) — **não existe `set`**. Não há global `set` no ambiente de navegador.

Consequências:

1. **Toda** callback de sync de `app.ts` lança `ReferenceError: set is not defined` ao ser invocada.
2. `Set.prototype.forEach` **aborta ao primeiro throw**. Como `app.ts` registra **antes** (na reidratação do store, na criação do módulo) e `useSync` registra **depois** (no mount), o handler de `app.ts` é sempre o **primeiro** da ordem de inserção.
3. No caminho do `BroadcastChannel` (`sync.ts:35`, sem `try/catch`), o throw escapa e **os handlers corretos de `useSync` nunca executam**.
4. No caminho do evento `storage` (`sync.ts:53-56`), o `try/catch` engole o erro — mas o `forEach` já abortou, então `useSync` também não executa.

**Efeito líquido:** a sincronização entre abas está **inteiramente inoperante**, e `app.ts:674-701` é código que nunca pode rodar. Os handlers não são apenas inócuos: são inalcançáveis por erro de escopo.

## 4.4 Handlers vazios / inócuos — CONFIRMADO

Mesmo ignorando o erro de escopo, 6 dos 7 são no-ops semânticos:

| Handler | Linha | Corpo | Efeito |
|---|---|---|---|
| `categories:changed` | `:684-686` | `set(state => ({ categories: get().categories }))` | atribui o estado atual a ele mesmo |
| `homepage:changed` | `:687-689` | idem | no-op |
| `users:changed` | `:690-692` | idem | no-op |
| `media:changed` | `:693-695` | idem | no-op |
| `finance:changed` | `:696-698` | idem | no-op |
| `settings:changed` | `:699-701` | idem | no-op |
| `products:changed` | `:674-683` | aplica add/update/delete **sem dedupe** | duplicação (agravada por Seção 4.2) |

`get` aqui resolve para `useAppStore.getState` (`:707`) — retorna o estado **atual**, o que torna os handlers no-op por construção.

## 4.5 Duas implementações concorrentes do mesmo contrato — CONFIRMADO

| | `app.ts:674-701` | `useSync.ts:8-173` |
|---|---|---|
| Registra quando | reidratação do store (criação do módulo) | `useEffect` no mount |
| Deduplica por ID | **não** (`:677`) | sim (`:13, :36, :99, :118, :135, :157`) |
| Cobre `promotions:changed` | **não** | sim (`:183`) |
| Cobre `full:sync` | **não** | sim (`:184`, mas ver Seção 4.6) |
| Trata `reorder` de products | **não** | sim (`:20-25`) |
| Estado | lança `ReferenceError` | correto |

Como `app.ts` registra primeiro e aborta o `forEach`, **`useSync` é alcançado apenas por mensagens cujo tipo `app.ts` não assinou** — ou seja, apenas `promotions:changed` e `full:sync`. Todo o resto nunca sincroniza.

## 4.6 `full:sync` não sincroniza — CONFIRMADO

`requestFullSync()` (`sync.ts:88-90`) emite `full:sync` com `{ action: undefined, tabId, ts }`. O único handler (`useSync.ts:169-173`) só age se `payload.action === 'reset'`. Logo, ao voltar a aba (`SyncProvider.tsx:10-16`) **nenhum dado é reidratado**. A única rota que funciona é `resetToDefaults()` (`app.ts:639`) — que substitui todo o estado pelos defaults, incluindo `users: [DEFAULT_ADMIN_USER, DEFAULT_ADMIN_USER_2]`.

## 4.7 Poluição de `localStorage` — CONFIRMADO

`sync.ts:70` grava `joias-products:changed`, `joias-users:changed`, `joias-categories:changed`, `joias-homepage:changed`, `joias-media:changed`, `joias-finance:changed`, `joias-promotions:changed`, `joias-settings:changed`, `joias-full:sync` a cada mutação, para sempre. Sem TTL, sem limite, sem limpeza. Como o payload de `media:changed` contém `dataUrl` base64 (`:543, :549`), **cada upload duplica o binário no `localStorage` de forma permanente**.

## 4.8 Loops — CONFIRMADO: nenhum

Não há realimentação. Os handlers aplicam `set` diretamente, sem chamar `broadcast`. `handleFullSync` chama `resetToDefaults()`, que faz `broadcast('full:sync', {action:'reset'})` (`app.ts:639`) — mas `app.ts` não assina `full:sync` e `sync.ts:32` filtra `sourceTabId === tabId` no canal, e o evento `storage` não dispara no mesmo contexto. Logo: **sem loop, mas também sem propagação de reset entre abas**.

## 4.9 Resumo do fluxo real

```
┌──────────────┐  addProduct/updateProduct/deleteProduct   ┌──────────────────────┐
│  ABa         │  updateCategory/... · updateHomepage/...  │  ABb (mesmo browser) │
│              │  registerUser/loginUser/loginAdmin         │                      │
│  useAppStore │  updateUser/deleteUser                    │  BroadcastChannel    │
│     │        │  addMedia/... · addFinanceRecord/...      │  ✗ ReferenceError    │
│     ▼        │  addPromotion/... · updateStoreConfig     │  ✗ useSync não roda  │
│  broadcast() │                                           │  ══ nada muda ══     │
└──────────────┘                                           └──────────────────────┘
       │                                                             ╳
       ╳  cliente em outro dispositivo, perfil ou processo
```

---

# 5. CANDIDATOS À API

Mapeamento mecânico a partir das ações existentes. Nenhuma ação nova é necessária — cada linha é a mesma operação, com I/O remoto.

## 5.1 Produtos — `app.ts:280-306`

| Operação atual | Assinatura | Endpoint candidato |
|---|---|---|
| `addProduct` | `(p) => Product` | `POST /api/products` |
| `updateProduct` | `(id, updates) => void` | `PATCH /api/products/:id` |
| `deleteProduct` | `(id) => void` | `DELETE /api/products/:id` |
| import lote | `AdminProductsPage:159` (`imported.forEach(addProduct)`) | `POST /api/products/import` |
| toggle `active` | `AdminProductsPage:113,116` | `PATCH /api/products/:id` |
| toggle `featured` | `AdminProductsPage:122` | `PATCH /api/products/:id` |
| **leitura (catálogo)** | `CatalogPage:90` etc. | `GET /api/products?categoria=&subcategoria=&q=&preco_min=&preco_max=&ordem=&page=` |
| **leitura (1 item)** | `ProductPage:70` | `GET /api/products/:slug` |
| contagem por categoria | `CatalogPage:183,209`, `CategoriesSection` | incluída no payload de `GET /api/categories` |

## 5.2 Categorias e subcategorias — `app.ts:308-374`

`addCategory` · `updateCategory` · `deleteCategory` · `reorderCategories` · `addSubcategory` · `updateSubcategory` · `deleteSubcategory`
→ `GET/POST/PATCH/DELETE /api/categories`, `POST /api/categories/reorder`, `.../subcategories`. Nota: `deleteCategory` (`:325-326`) e `deleteSubcategory` (`:366-367`) já validam vínculo com produtos no cliente — **essa regra precisa existir no servidor**.

## 5.3 Configuração da loja — `app.ts:615-618`

`updateStoreConfig` → `PATCH /api/settings`. Leitura → `GET /api/settings`, consumida por **15** arquivos (Seção 2). Export/import de backup (`AdminSettingsPage:144-180`) → `GET /api/backup` e `POST /api/backup/restore`.

## 5.4 Homepage — `app.ts:376-414`

`updateHomepage` · `reorderHomepageSections` · `addBanner` · `updateBanner` · `deleteBanner` → `GET/PATCH /api/homepage`, `POST/PATCH/DELETE /api/homepage/banners`, `POST /api/homepage/sections/reorder`. **Requisito adicional:** `HomePage.tsx:19-33` precisa passar a renderizar a partir de `homepage.sections` — hoje não há endpoint que resolva isso sozinho.

## 5.5 Usuários e autenticação — `app.ts:416-538`

| Operação atual | Endpoint candidato |
|---|---|
| `registerUser` / `registerAndLogin` | `POST /api/auth/register` |
| `loginUser` | `POST /api/auth/login` |
| `loginAdmin` (3 fontes: `users[]`, `.env`, `localStorage`) | `POST /api/auth/login` com `role` — **as 3 fontes colapsam em 1** |
| `logout` | `POST /api/auth/logout` (revogação real) |
| sessão reidratada por 3 guards | `GET /api/auth/me` |
| `updateUser` (perfil) | `PATCH /api/users/me` |
| `updateUser` (admin) | `PATCH /api/users/:id` |
| `deleteUser` | `DELETE /api/users/:id` |
| trocar senha | `POST /api/users/me/password` — hoje `ProfilePage:120-121` grava hash no array local |

`passwordHash` **deixa de existir no cliente**. Isso elimina de uma vez: hash no bundle, hash no `localStorage`, comparação no cliente, `updateUser` sem guarda de papel, e o bypass por `role`.

## 5.6 Estoque — `app.ts:609-613` + `AdminStockPage:86-87`

`addStockMovement` e o `updateProduct({stock})` paralelo → `POST /api/stock/movements`, que **no servidor** aplica o ajuste em `product.stock` na mesma transação. `GET /api/stock?low=true`, `GET /api/products/:id/movements`, `GET/PATCH /api/settings` (para `lowStockThreshold`, hoje no nível errado da leitura).

## 5.7 Imagem / mídia — `app.ts:540-557`

`addMedia` · `updateMedia` · `deleteMedia` → `POST /api/media` (multipart ou `POST /api/media/presign` + `PUT` direto ao storage), `PATCH/DELETE /api/media/:id`, `GET /api/media`. O `dataUrl` (`:86`) é substituído por URL. `deleteMedia` já valida `usedBy` (`:554`) — a regra vai para o servidor. Os 4 consumidores de `compressImage` (`AdminMediaPage`, `AdminProductFormPage`, `AdminHomepagePage:136`, `AdminCategoriesPage:92`) passam a enviar arquivo, não base64.

## 5.8 Pedido — **novo, sem equivalente atual**

`POST /api/orders` (transacional: valida estoque, debita, grava pedido, incrementa `usedCount` do cupom) · `GET /api/orders/me` (substitui `MOCK_ORDERS`, `OrdersPage:51-109`) · `GET /api/orders` (admin) · `PATCH /api/orders/:id/status` (admin) · `GET /api/orders/:id`. **Exige backend desde o primeiro dia** — não há como simular.

## 5.9 Cupons / promoções — `app.ts:592-607`

`addPromotion` · `updatePromotion` · `deletePromotion` → `GET/POST/PATCH/DELETE /api/promotions` · `POST /api/coupons/validate` (no checkout) · o `usedCount` (`:112`) passa a ser transacional do servidor.

## 5.10 Avaliações — `stores/reviews.ts`

`GET /api/products/:id/reviews` · `POST /api/products/:id/reviews` · `PATCH/DELETE /api/reviews/:id` (moderação).

## 5.11 Canal de tempo real — substitui `lib/sync.ts` por completo

`GET /api/events` (SSE) contendo `{ resource, action, payload }` — mapeia 1:1 dos 9 `SyncMessageType` de `sync.ts:4-13`, mais `full:sync` funcional como re-hidratação. Reavaliar WebSocket só se surgir necessidade bidirecional (não identificada). `EventSource` é nativo e não exige dependência.

## 5.12 Fora do escopo da API

`joias-cart`, `joias-favorites`, `joias-recent-products`, `joias-theme`, `joias-recent-searches`, `useToastStore`, `useQuickViewStore`, `useProduct3DStore`, `useAppStore().ui` — ver Seção 6.

---

# 6. DADOS QUE PODEM CONTINUAR LOCAIS

## 6.1 Permanecer local — sem servidor (estado de UI/cache)

| Dado | Chave | Justificativa |
|---|---|---|
| Carrinho | `joias-cart` | Não é dado comercial; deve sobreviver a logout |
| Favoritos | `joias-favorites` | Preferência individual; guarda só IDs |
| Vistos recentemente | `joias-recent-products` | Puramente local |
| Tema | `joias-theme` | UI |
| Busca recente | `joias-recent-searches` | UI |
| Toasts, quick-view, estado 3D | — | Efêmero, em memória |
| `useAppStore().ui` | `joias-app.ui` | `sidebarOpen`, `theme` |
| Pré-visualização de upload | `blob:` URL | Descartável por definição |
| Filtros de UI do catálogo | `URLSearchParams` | Já estão no router |

**Total: ~4–6 KB.** É a linha de base. Hoje `joias-app` carrega também products, users, media, finance, promotions, stockMovements, categories, homepage e storeConfig.

## 6.2 Cache local de dados do servidor (com autoridade no servidor)

| Dado | Onde fica hoje | Onde deve ficar |
|---|---|---|
| Snapshot de produtos | `joias-app.products` | memória do Zustand + revalidar via `GET /api/products` (com `ETag`/`updatedSince`) |
| Snapshot de categorias | `joias-app.categories` | idem |
| `storeConfig` | `joias-app.storeConfig` | idem |
| `homepage` | `joias-app.homepage` | idem |
| Carrinho (objetos `Product` completos) | `joias-cart` | **manter só `productId` + `quantity`**, hidratar do servidor/cache |

## 6.3 Autoridade exclusiva do servidor

Credenciais e `passwordHash` · sessões e tokens · papéis e permissões · preço, desconto e estoque · pedidos · imagens (binário) · cupons e `usedCount` · avaliações · config da loja · homepage · categorias e subcategorias · financeiro · movimentações de estoque · notificações de reposição · log de auditoria.

## 6.4 Ponto de atenção

`useAppStore()` é chamado **sem seletor** em 24 arquivos (Seção 3.1). Enquanto os dados vierem do `localStorage` isso é tolerável; com dados vindo da rede, cada mutação re-renderiza todos os consumidores. **Este é o principal custo de performance a antecipar** — não um detalhe de estilo.

---

# 7. RISCOS DA MIGRAÇÃO

| # | Risco | Causa | Gravidade | Classe |
|---|---|---|---|---|
| M-01 | **Regressão silenciosa em preço/estoque** | `ProductPage:70` lê estático enquanto `:105` lê o store. Unificar a fonte altera o que o cliente vê. Se a migração inverter a direção (store → estático), preços editados somem | Crítica | CONFIRMADO |
| M-02 | **Perda de dados de `localStorage` já gravados** | `AdminSettingsPage:144-180` é o único backup. Importar estado novo sem ler o antigo apaga catálogo, estoque, promoções e clientes | Crítica | CONFIRMADO (mecanismo) / DESCONHECIDO (existência de dados reais) |
| M-03 | **Colisão de namespace de ID** | Seed usa `p001`; `generateId` (`:194`) usa base36 de `Date.now()`. Importar para o banco sem regra de conflito produz chaves primárias ambíguas | Alta | CONFIRMADO |
| M-04 | **`Category` é união de literais (`types/index.ts:1-4`)** | `AdminCategoriesPage:118` contorna com `as any`. Se o banco passar a aceitar categorias livres, `Product.category` e as rotas (`App.tsx:59-61`) ficam divergentes do tipo | Alta | CONFIRMADO |
| M-05 | **Banners nunca foram renderizados** | `AdminHomepagePage` grava; nenhum componente lê. Ao ligar `HomePage` a `homepage.sections`, componentes ainda **inexistentes** podem ser exigidos por `sections[].type` (`app.ts:33`: 10 tipos) | Alta | CONFIRMADO |
| M-06 | **Re-hidratação dual** | Hoje `ProtectedRoute`, `AuthLayout` e `RequireAuthOrRegister` reidratam sessão do `localStorage` (`:11, :57, :74`). Com `GET /api/auth/me` assíncrono, os 3 guards rodam antes da resposta → redirect incorreto | Alta | PROVÁVEL |
| M-07 | **`QuotaExceededError` deixa de ser visível** | Com API, o erro de escrita local some do caminho crítico — mas `resetToDefaults` e import/export continuam dependendo de `localStorage` | Média | CONFIRMADO |
| M-08 | **Carrinho com `Product` embutido** | `types:92`. Se o preço mudar, o carrinho exibe o preço antigo com estado novo → inconsistência de valor | Média | CONFIRMADO |
| M-09 | **Re-render em cascata** | 24 chamadas sem seletor (Seção 6.4) + revalidação por SSE multiplicam renders e podem causar *jank* no 3D (`Product3DSection`) | Média | PROVÁVEL |
| M-10 | **Perda do bypass implícito de `isAdmin`** | `ProtectedRoute:16,62,79` deriva `isAdmin` do objeto persistido. Ao remover `joias-auth-user`, todo admin precisa reautenticar | Média | CONFIRMADO |
| M-11 | **`broadcast` como API implícita** | Nenhum componente chama `broadcast` diretamente — só o store. É o que torna a substituição viável. **Risco de que a superfície creça** se a DAL chamar `broadcast` diretamente | Baixa (hoje) / Alta (sereated) | CONFIRMADO |
| M-12 | **`finance` tem dois mercados** | `app.ts:559-590` e `stores/finance.ts`. Migrar a errada perde lançamentos | Média | CONFIRMADO |
| M-13 | **`auth` não é persistido, mas é reconstruído de 3 lugares** | Se a sessão virar cookie `HttpOnly`, os 3 guards precisam de reescrita coordenada | Média | CONFIRMADO |
| M-14 | **Ordenação por `createdAt` do cliente** | `FeaturedProducts:10` usa `b.localeCompare(a)` sobre `createdAt` gerado no navegador (`:198`). Clock skew entre admin e servidor altera "Novidades" | Média | PROVÁVEL |
| M-15 | **`isPlaceholderValue` mascara dado ruim** | `ProductPage:40,58` esconde valores `[...]` em vez de falhar. Dados placeholder vindos do banco passam despercebidos | Média | CONFIRMADO |
| M-16 | **Rollback sem rede de segurança** | Sem repositório git (`fatal: not a git repository`), a migração é irreversível | Crítica | CONFIRMADO |
| M-17 | **`node_modules/` ausente; build nunca validado** | Nenhuma verificação de tipo ou build foi executada neste ambiente. O baseline de regressão é desconhecido | Alta | CONFIRMADO |

---

# 8. ARQUIVOS ENVOLVIDOS

> Listados para referência. **Nenhum foi modificado.**

## 8.1 Núcleo da futura camada de dados (a introduzir)

```
src/data/contract.ts          (novo)   interfaces de repositório
src/data/api/*.ts             (novo)   implementações HTTP + SSE
src/data/local/*.ts           (novo)   implementação IndexedDB/localStorage
src/data/selectors.ts         (novo)   seletores Zustand memoizados
```

## 8.2 Store central — maior superfície de mudança

```
src/stores/app.ts             (708 linhas, 9 fatias, 7 subscriptions com bug de escopo)
```

## 8.3 Fontes estáticas → devem virar seed

```
src/data/products.ts          consumido por ProductPage:21, HomePage:9, SearchOverlay:5
src/config/navigation.ts      consumido por CatalogPage:6, SearchOverlay:6, CategoriesSection:4,
                                         Header:5, MobileMenu:5
src/config/store.ts           consumido por 15 arquivos (Seção 2)
src/data/images.ts            imagem de produto por slug — precisa ir para o banco
```

## 8.4 Storefront — leem fonte errada

```
src/pages/ProductPage.tsx               :70 (estático) vs :105 (store) — mesma tela
src/components/layout/SearchOverlay.tsx :5, :35, :57
src/pages/HomePage.tsx                  :9, :19-33 (ignora homepage.sections)
src/pages/CatalogPage.tsx               :6 (CATEGORIES/SUBCATEGORIES estáticos)
src/components/home/CategoriesSection.tsx :4, :21
src/components/home/FeaturedProducts.tsx  :10 (createdAt do cliente)
src/components/layout/Header.tsx        :5 (NAV_LINKS)
src/components/layout/MobileMenu.tsx     :5 (NAV_LINKS)
```

## 8.5 Storefront/admin — `useAppStore()` sem seletor (24 arquivos)

```
src/components/admin/AdminLayout.tsx:30      src/components/auth/ProtectedRoute.tsx:6,29,44,54,71
src/pages/ProductPage.tsx:71                 src/pages/CatalogPage.tsx:36
src/pages/CollectionsPages.tsx:9,39          src/pages/FavoritesPage.tsx:12
src/pages/ProfilePage.tsx:49                 src/pages/OrdersPage.tsx:103
src/pages/LoginPage.tsx:13                   src/pages/RegisterPage.tsx:13
src/pages/AdminDashboardPage.tsx:18
src/pages/admin/AdminProductsPage.tsx:18         src/pages/admin/AdminProductFormPage.tsx:101
src/pages/admin/AdminCategoriesPage.tsx:40       src/pages/admin/AdminUsersPage.tsx:14
src/pages/admin/AdminMediaPage.tsx:17            src/pages/admin/AdminHomepagePage.tsx:45
src/pages/admin/AdminPromotionsPage.tsx:50       src/pages/admin/AdminStockPage.tsx:26
src/pages/admin/AdminSettingsPage.tsx:14
```

## 8.6 Sincronização (substituição completa)

```
src/lib/sync.ts                    92 linhas, 2 mecanismos de emissão, ReferenceError nos subscribers
src/hooks/useSync.ts               208 linhas, implementação concorrente e correta
src/components/providers/SyncProvider.tsx
src/stores/app.ts:674-701
```

## 8.7 Autenticação

```
src/components/auth/ProtectedRoute.tsx   3 guards reidratando do localStorage
src/pages/LoginPage.tsx:59-60             src/pages/RegisterPage.tsx:58-59
src/pages/admin/AdminSettingsPage.tsx:94,113
src/stores/app.ts:444-521                 registerUser/loginUser/loginAdmin
src/lib/crypto.ts                         hashPassword/verifyPassword; signJWT/verifyJWT mortos
```

## 8.8 Estoque / preço / mídia / backup

```
src/pages/admin/AdminStockPage.tsx:26,86,87      lowStockThreshold no nível errado
src/pages/admin/AdminProductsPage.tsx:19
src/pages/admin/AdminProductFormPage.tsx:102,471
src/lib/image-utils.ts:78-88                    compressImage → dataUrl
src/pages/admin/AdminSettingsPage.tsx:144-180   export/import de backup
```

## 8.9 Legado (candidatos a remoção — 0 importadores, confirmado)

```
src/stores/auth.ts           src/stores/admin.ts       src/stores/finance.ts
src/pages/AdminLoginPage.tsx
src/components/three/ProductScene.tsx       src/components/three/HeroScene.tsx
```

---

# 9. INFORMAÇÕES FALTANTES

| # | Decisão | Bloqueia | Classe |
|---|---|---|---|
| 1 | **Banco:** relacional (Postgres/MySQL) ou documento? Determina se `Category` continua enum de 3 valores ou vira entidade livre (M-04) | modelagem | DESCONHECIDO |
| 2 | **Volume estimado de SKUs e imagens.** Define paginação, se o catálogo cabe em memória e se a busca vai para o servidor | `GET /api/products`, busca | DESCONHECIDO |
| 3 | **Mídia: própria ou object storage?** `data/images.ts` usa Unsplash com IDs fixos; fotos próprias mudam o volume de 2 ordens de grandeza | `POST /api/media` | DESCONHECIDO |
| 4 | **Existe instalação/dados reais em produção?** Condiciona a estratégia de migração e o risco M-02 | idempotência, migração | DESCONHECIDO |
| 5 | **`localStorage` precisa ser preservado/migrado?** | plano de migração | DESCONHECIDO |
| 6 | **Checkout:** só WhatsApp ou haverá gateway de pagamento? Se houver pagamento, `orders` + estoque + `usedCount` são transacionais desde o dia 1 | Seção 5.8 | DESCONHECIDO |
| 7 | **Auth: cookie `HttpOnly` ou token opaco em header?** Afeta os 3 guards e o CORS | `POST /api/auth/login` | DESCONHECIDO |
| 8 | **Quantos administradores? Papéis além de `admin`/`user`?** `User.role` (`app.ts:59`) é binário | RBAC | DESCONHECIDO |
| 9 | **Financeiro é real ou demo?** `AdminDashboardPage` já exibe lucro | se entra no escopo | DESCONHECIDO |
| 10 | **SSE ou WebSocket?** Recomendo SSE (Seção 5.11); confirmar se há requisito de envio bidirecional | transporte de tempo real | DESCONHECIDO |
| 11 | **Avaliações são públicas e moderadas?** Hoje `joias-reviews` é isolado e sem moderação | Seção 5.10 | DESCONHECIDO |
| 12 | **`docs/adimim.md:258-286` (sincronização via WebSocket/SSE) é requisito real?** A decisão de hospedagem foi tomada, mas a spec de tempo real permanece ambígua | escopo | DESCONHECIDO |
| 13 | **Prazo e orçamento.** Determina se a entrega é fase única ou incremento | sequenciamento | DESCONHECIDO |

---

# 10. RECOMENDAÇÃO

**Menor alteração que prepara o frontend para `React → DAL → API → Banco` sem reescrever a aplicação.**

## 10.1 O que não fazer

Não criar um store novo. Não migrar componentes para hooks de fetching. Não trocar `useAppStore` por `useQuery`/`useSWR`. Não introduzir Redux Toolkit, nem um ORM no cliente, nem um framework de formulário. Qualquer uma dessas escolhas toca dezenas de componentes e é a causa típica de reescrita.

## 10.2 A ideia central

> **Manter `useAppStore` exatamente como está — nome, slices, assinaturas, `useAppStore()` sem seletor — e trocar apenas a *origem* dos dados por trás dele.**

`useAppStore` passa a ser um **cache populado por um repositório**, em vez de um **banco de dados no navegador**. A assinatura pública não muda. Nenhum componente muda.

## 10.3 As quatro mudanças

**(1) Um contrato, duas implementações** — `src/data/contract.ts`

```ts
export interface CatalogRepository {
  listProducts(q: ProductQuery): Promise<{ items: Product[]; total: number }>
  getProduct(slugOrId: string): Promise<Product | null>
  createProduct(p: ProductInput): Promise<Product>
  updateProduct(id: string, p: Partial<ProductInput>): Promise<Product>
  deleteProduct(id: string): Promise<void>
  // ... categorias, settings, homepage, media, orders, promotions, auth
}
```

Duas implementações, mesma interface: `LocalRepository` (localStorage/IndexedDB) e `ApiRepository` (fetch + SSE). Seletor por `import.meta.env.VITE_DATA_SOURCE`. Isso permite **entregar a loja funcionando antes do backend existir** e religar depois sem tocar em UI.

**(2) `lib/sync.ts` vira `lib/realtime.ts` com a mesma forma, e `app.ts` deixa de falar com ele**

Os 9 `SyncMessageType` de `sync.ts:4-13` já são o contrato de eventos necessário. Substituir a implementação por SSE mantém `broadcast`/`subscribe` e faz a troca ser invisível para o store. Corrigir de passagem: `set` fora de escopo (Seção 4.3), dedupe em `app.ts:676`, os 6 handlers no-op, `requestFullSync` que não reidrata, e a gravação permanente em `joias-<type>`.

**(3) Uma única fonte de verdade por entidade — 6 arquivos**

Os 3 módulos estáticos viram **seed** e o storefront passa a ler `useAppStore`. Concretamente: `ProductPage:70` e `SearchOverlay:5,35,57` passam a ler o store; `CategoriesSection:4`, `CatalogPage:6`, `SearchOverlay:6` passam a ler `categories` do store; `Header:5` e `MobileMenu:5` passam a derivar de `categories`. Os 15 consumidores de `@/config/store` passam a ler `storeConfig`. `HomePage:19-33` passa a renderizar `homepage.sections`.

**Esta é a mudança de maior risco e a de maior retorno** — sem ela, a API continua alimentando metade da tela. Mas é a única que exige tocar em componente, e ainda assim são ~12 arquivos, todos por troca de import.

**(4) Auth sai do `localStorage` e vira chamada**

`registerUser`/`loginUser`/`loginAdmin` colapsam de 3 fontes (`users[]`, `.env`, `joias-admin-credentials`) em um `POST /api/auth/login`. Os 3 guards de `ProtectedRoute.tsx` passam a reidratar de `GET /api/auth/me`. `passwordHash` desaparece do cliente — o que elimina de uma vez o hash no bundle, o hash no `localStorage` e o bypass por `role`.

## 10.4 Ordem sugerida

| Passo | O quê | Depende de | Risco |
|---|---|---|---|
| 0 | `git init` + baseline + export JSON do `localStorage` atual | — | Baixo |
| 1 | Build limpo (`npm ci && typecheck && lint && build`) para estabelecer baseline | 0 | Baixo |
| 2 | `contract.ts` + `LocalRepository` extraindo a lógica **de dentro** de `app.ts` | 1 | Baixo — comportamento idêntico |
| 3 | `useAppStore` passa a ser cache do repositório; `api.ts` vira stub que lança "não configurado" | 2 | Baixo — a flag `VITE_DATA_SOURCE` mantém tudo local |
| 4 | Corrigir `lib/sync.ts` e os subscribers de `app.ts` | 2 | Médio |
| 5 | Unificar as 6 fontes estáticas | 3 | **Alto** — único passo que toca componente |
| 6 | Trocar `lib/sync.ts` por SSE | 3, 4, backend no ar | Médio |
| 7 | Migrar auth para `POST /api/auth/login` + `/me` | 3, backend no ar | **Alto** — remove o bypass; exige rodar os 3 guards em conjunto |
| 8 | Media → upload; `dataUrl` → URL | 3, backend no ar | Médio |
| 9 | `POST /api/orders` transacional, substituindo `MOCK_ORDERS` | 3, backend no ar | Alto |
| 10 | Adicionar seletores Zustand nos 24 call sites sem seletor | 3 | Baixo — puramente reativo |

## 10.5 Por que esta é a menor alteração

| Pergunta | Resposta |
|---|---|
| Os componentes mudam? | **Não**, exceto por ~12 arquivos de troca de import no passo 5 |
| A assinatura de `useAppStore` muda? | **Não** |
| Os 24 call sites sem seletor quebram? | **Não** — a API pública é idêntica |
| Dá para entregar antes do backend? | **Sim** — os passos 0–5 não dependem de servidor |
| Dá para reverter? | **Sim**, até o passo 6, via a flag `VITE_DATA_SOURCE` |
| A sincronização em tempo real é atendida? | **Sim**, no passo 6, substituindo `BroadcastChannel` por SSE |
| Se o modelo de hospedagem mudar depois? | A interface `CatalogRepository` não muda; só a implementação `ApiRepository` |

## 10.6 Pré-condições

1. **Passo 0 é obrigatório.** Não há repositório git. Sem baseline, os passos 2–5 são irreversíveis.
2. **Passo 1 é obrigatório.** `node_modules/` não existe; nenhuma verificação de tipo ou build foi executada. Sem baseline de build, qualquer regressão de tipo é indistinguível de uma pré-existência.
3. **Os passos 2 e 3 são o ponto sem retorno sem backend.** Depois deles, `app.ts` depende da interface do repositório. Antes deles, tudo é local. Vale confirmar a Seção 9 antes de cruzar esse limite.

---

**Nenhum código foi implementado. Nenhum arquivo do projeto foi alterado.**
