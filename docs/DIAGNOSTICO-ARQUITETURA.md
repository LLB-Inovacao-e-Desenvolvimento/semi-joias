# Diagnóstico Técnico de Arquitetura

**Projeto:** Catálogo de Joias / Semi-Joias / Perfumes
**Data:** 2026-09-26
**Escopo:** investigação de arquitetura, diagnóstico e estratégia de estabilização
**Natureza:** somente leitura — nenhum arquivo de código-fonte foi alterado

---

## Legenda de classificação

| Marca | Significado |
|---|---|
| **CONFIRMADO** | Verificado diretamente no código, por grafo de importações ou por execução de verificação |
| **PROVÁVEL** | Mecanismo confirmado; ocorrência ou impacto depende de condição não observada |
| **HIPÓTESE** | Plausível, sem evidência direta no repositório |
| **DESCONHECIDO** | Requer informação do proprietário do projeto |

---

## 0. Metodologia

1. Leitura integral de `app/src/` (98 arquivos `.ts`/`.tsx`).
2. Construção do grafo de importações completo (resolução de alias `@/` e relativos).
3. Análise de alcançabilidade a partir de `src/main.tsx` — 94 de 98 arquivos alcançáveis, 4 órfãos. **Corrigido na FASE 0:** a primeira versão deste documento usou busca de `import` estático e reportou 6 órfãos. `three/HeroScene.tsx` e `three/ProductScene.tsx` **são alcançáveis** via `React.lazy(() => import(...))` (`GoldRing3D.tsx:4` e `Product3DSection.tsx:24`). O build real da FASE 0 emitiu chunks para ambos, confirmando.
4. `grep` por `fetch(`, `axios`, `XMLHttpRequest`, `import.meta.env`, `@ts-nocheck`, `localStorage.*`.
5. Enumeração de todas as chaves de `localStorage` e de todos os stores Zustand.
6. Leitura de `docs/` (5 documentos), `plan/` (6 documentos), `README.md`, `README-INSTALACAO.md`, `start.bat`, `start.sh`, `vercel.json`, `vite.config.ts`, `tsconfig.*`, `.env.example`, `.gitignore`, `.oxlintrc.json`, inventário de `dist/`.
7. Verificação criptográfica dos hashes de senha embutidos, por cálculo independente de PBKDF2-SHA256/100.000 iterações com os salts presentes no código.

---

## 1. Respostas diretas às 19 perguntas

| # | Pergunta | Resposta curta | Classificação |
|---|---|---|---|
| 1 | Qual é a arquitetura real? | SPA React 19 client-side, **sem backend**, persistência total em `localStorage`, sincronização intra-navegador, deploy estático (Vercel) **ou** servidor local (`vite preview`) | CONFIRMADO |
| 2 | Quais módulos são realmente utilizados? | 94 de 98. Stores vivos: `app`, `cart`, `favorites`, `recent`, `reviews`, `theme`, `toast`, `quickView`, `product3d` | CONFIRMADO |
| 3 | Quais módulos parecem ser legado? | 4 órfãos: `stores/auth.ts`, `stores/admin.ts`, `stores/finance.ts`, `pages/AdminLoginPage.tsx` | CONFIRMADO |
| 4 | Qual a fonte de verdade de cada entidade? | **7 de 9 entidades estão divididas ou inexistentes** — tabela na § 4 | CONFIRMADO |
| 5 | Quais dados podem permanecer locais? | Carrinho, favoritos, vistos recentemente, tema, busca recente, estado de UI. Total: ~4–6 KB | CONFIRMADO |
| 6 | Quais dados obrigatoriamente vão para backend? | Credenciais, sessões, papéis, preços, estoque, pedidos, imagens, cupons, financeiro, config, log de auditoria | CONFIRMADO |
| 7 | Riscos reais da autenticação atual? | 3 críticos: bypass por `localStorage`, credenciais padrão no código, hash de senha no navegador | CONFIRMADO |
| 8 | Quais rotas deveriam ser públicas? | Home, catálogo, categorias, produto, ofertas, novidades, sobre, contato, políticas, 404, busca | CONFIRMADO (análise) |
| 9 | Como deveria funcionar a autorização admin? | Decisão no servidor, sessão opaca, `401/403` como autoridade; guard de rota no cliente é apenas UX | CONFIRMADO (análise) |
| 10 | O BroadcastChannel pode ser mantido? | Sim, **apenas** para estado de UI local. Não para sincronização admin↔cliente | CONFIRMADO |
| 11 | O que migrar para IndexedDB? | `media` (data URLs), rascunhos, imagens em edição, histórico de navegação | CONFIRMADO |
| 12 | O que migrar para storage de arquivos? | Todos os binários de imagem: `./data/uploads` ou objeto | CONFIRMADO |
| 13 | Quais contratos de API seriam necessários? | 9 grupos de recursos — § 13 | CONFIRMADO (análise) |
| 14 | Qual o modelo mínimo de banco? | 11 tabelas + SQLite local (ou Postgres, conforme D-01) — § 14 | CONFIRMADO (análise) |
| 15 | O que pode mudar sem reescrever o frontend? | Fases 0–3 + camada de dados (Fase 4). **Nenhum componente precisa mudar** | CONFIRMADO |
| 16 | Quais arquivos podem ser removidos? | 4 órfãos, com 1 ressalva sobre `stores/admin.ts` | CONFIRMADO |
| 17 | O que impede uma versão de produção? | 12 bloqueadores — § 17 | CONFIRMADO |
| 18 | Ordem que minimiza risco? | 17 passos em 7 fases — § 18 | CONFIRMADO (análise) |
| 19 | Quais decisões ainda faltam? | 12 perguntas, 5 bloqueantes — § 19 | DESCONHECIDO |

---

### Arquitetura atual

**Não existe backend. Zero chamadas de rede.** `grep` por `fetch(`, `axios` e `XMLHttpRequest` em `src/` retorna **0 resultados**. As únicas leituras de `import.meta.env` são `VITE_ADMIN_EMAIL` e `VITE_ADMIN_PASSWORD_HASH`:

- `src/stores/app.ts:480-481`
- `src/pages/LoginPage.tsx:41`, `:67`
- `src/pages/admin/AdminSettingsPage.tsx:93`, `:110`

Nenhuma delas é usada para dados de negócio. As variáveis `VITE_STORE_NAME`, `VITE_STORE_WHATSAPP`, `VITE_STORE_INSTAGRAM` e `VITE_STORE_EMAIL` existem no `.env` e **não são lidas por nenhum código**.

#### Stack efetiva

| Camada | Implementação real |
|---|---|
| Build | Vite 8 (rolldown) + `@vitejs/plugin-react` 6 — sem SSR, sem SSG |
| UI | React 19.2, React Router 7.18, Tailwind CSS 4.3, Motion 13, lucide-react |
| 3D | @react-three/fiber 9 + drei 10 + three 0.185 |
| Estado | Zustand 5 — 9 stores, 7 com `persist` em `localStorage` |
| Persistência | `localStorage` exclusivamente (nunca `sessionStorage`, IndexedDB ou cookie) |
| Sincronização | `BroadcastChannel('joias-sync')` + evento `storage` — **intra-navegador, intra-origin** |
| Autenticação | 100% cliente: PBKDF2 via Web Crypto + token fictício `Date.now()+Math.random()` |
| Deploy | `vercel.json` (SPA estática) **e** `start.bat`/`start.sh` (`vite preview --port 3000 --host`) |

#### O modelo de distribuição pretendido é instalação local

Evidência convergente:

- `plan/PLANO-REBUILD.md:3` — "pronto para instalacao no PC do comprador"
- `plan/PLANO-REBUILD.md:224-237` — Fase 5: "Estrutura de distribuicao"
- `README-INSTALACAO.md:23-27` — "dê duplo clique em `start.bat`"
- `README-INSTALACAO.md:97-106` — acesso por `http://SEU-IP:3000`
- `start.bat:90` — `npm run preview -- --port 3000 --host`

**Consequência decisiva:** nesse modelo, `localStorage` é **por navegador**. O administrador e o visitante que abre `http://192.168.1.50:3000` no celular estão em navegadores diferentes e **não compartilham nenhum estado**. O requisito de sincronização instantânea (`docs/adimim.md:258-286`) é impossível de satisfazer no modelo atual, independentemente de bugs.

#### Estado do build

- **`node_modules/` não existe.** O build nunca foi executado neste ambiente. **[SUPERADO NA FASE 0]**
- **`dist/` está desatualizado.** Contém `assets/HeroScene-CzqW1wBh.js` e `assets/ProductScene-Dxp0E7kY.js`, mas ambos os arquivos-fonte são inalcançáveis. O build publicado é anterior à refatoração. **[CORRIGIDO NA FASE 0: ambos SÃO alcançáveis via `React.lazy(() => import(...))` — `GoldRing3D.tsx:4` e `Product3DSection.tsx:24`. Ver `docs/BASELINE-FASE-0.md`]**
- **Chunk `three` de 912 KB** em `dist/assets/three-iMpp3qSX.js`, apesar de `manualChunks` separado. `chunkSizeWarningLimit: 1000` (`vite.config.ts:45`) mascara o alerta.
- **`package.json:30`** declara `optionalDependencies` apenas com `@rolldown/binding-win32-x64-msvc`, porém `start.sh` é distribuído para macOS/Linux.

---

### Problemas confirmados

| # | Problema | Evidência | Impacto |
|---|---|---|---|
| **C-01** | **Bypass trivial de autorização administrativa** | `ProtectedRoute.tsx:36` confia em `auth.isAdmin`, derivado de `localStorage['joias-auth-user']` (`ProtectedRoute.tsx:11-18`, `:57-64`, `:74-81`). `AppState.auth` não é persistido (`app.ts:645-656` exclui `auth`) | Escrever `localStorage['joias-auth-user']='{"id":"x","role":"admin"}'` + `localStorage['joias-auth-token']='x'` no console concede acesso total a `/admin`. **Qualquer visitante anônimo.** |
| **C-02** | **Credenciais admin padrão fixas no código-fonte, confirmadas válidas** | `app.ts:203-226`. Verificado por cálculo de PBKDF2-SHA256/100k com os salts do código: `admin123` reproduz exatamente os hashes de `admin@admin.com` **e** `admin@gmail.com` | Login admin trivial. **Não é removível pela configuração:** `loginAdmin` (`app.ts:469-478`) consulta `users[]` **antes** do `.env`, e `onRehydrateStorage` (`app.ts:669-673`) reinsere os dois admins se ausentes. |
| **C-03** | **Hash de senha de todos os usuários em `localStorage`, em claro** | `app.ts:58` (`User.passwordHash`) + `app.ts:652` (`users: state.users` no `partialize`) + `LoginPage.tsx:60` grava `joias-auth-user` com o usuário completo | Qualquer pessoa com acesso ao navegador, XSS ou extensão extrai hash + salt e faz força bruta offline. |
| **C-04** | **Verificação de senha executada no cliente** | `app.ts:453` e `app.ts:471` (`verifyPassword`) | Não existe fronteira de confiança. O hash só protege contra leitura casual do `.env`. |
| **C-05** | **`VITE_ADMIN_PASSWORD_HASH` embutido no bundle** | `app.ts:481` — variáveis `VITE_*` são literalmente inline no JS pelo Vite | O hash do admin é público em `dist/assets/index-*.js`. |
| **C-06** | **Home atrás de `RequireAuthOrRegister`** | `App.tsx:36-40` | Visitante anônimo em `/` é redirecionado para `/register`. Bloqueia indexação e eleva abandono. |
| **C-07** | **Produtos com duas fontes de verdade** | `ProductPage.tsx:70`, `HomePage.tsx:17`, `SearchOverlay.tsx:5,35,57` leem `data/products.ts` (estático, 18 itens). `CatalogPage.tsx:36`, `CategoriesSection.tsx:10`, `FeaturedProducts.tsx:8` e todo o admin leem `useAppStore().products` | Preço e estoque editados no admin **não** aparecem em `/produto/:slug` nem na busca. Viola `docs/adimim.md:290-303`. |
| **C-08** | **Categorias com duas fontes de verdade** | Storefront usa `CATEGORIES` de `config/navigation.ts` (`CategoriesSection.tsx:4,21`, `Header`, `MobileMenu`, `SearchOverlay`, `CatalogPage.tsx:6`). `AdminCategoriesPage.tsx` edita `useAppStore().categories`, que **nenhum** componente do storefront lê | CRUD de categorias é no-op para o cliente. |
| **C-09** | **Configurações da loja com duas fontes de verdade** | ~20 componentes importam `STORE` de `config/store.ts`. `AdminSettingsPage.tsx:14,67` grava `storeConfig` no store | Editar nome, WhatsApp ou endereço no painel **não altera a loja**. |
| **C-10** | **Checkout quebrado com valores placeholder** | `config/store.ts:9` = `"[WHATSAPP DA LOJA]"` → `WHATSAPP_NUMBER` = `""` (`config/store.ts:22`) → `openWhatsApp` monta `https://wa.me/?text=...` (`utils/whatsapp.ts:35`). `CartPage.tsx:19-21` chama sem guarda. `HAS_WHATSAPP` protege apenas o botão flutuante (`Layout.tsx:30`) | "Finalizar pelo WhatsApp" abre URL inválida. |
| **C-11** | **Editor de homepage desconectado** | `AdminHomepagePage.tsx` grava `useAppStore().homepage`. `HomePage.tsx:20-33` renderiza lista fixa de componentes e não lê `homepage` | Banners, seções, ordem e hero não funcionam. |
| **C-12** | **`lowStockThreshold` lido do nível errado do estado** | `AdminStockPage.tsx:26`, `AdminProductsPage.tsx:19`, `AdminProductFormPage.tsx:102` desestruturam do topo de `useAppStore()`, mas o campo só existe em `storeConfig.lowStockThreshold` (`app.ts:140`, `:615`) | Sempre `undefined` → sempre cai no fallback `5`. O input de `AdminProductFormPage.tsx:471` mostra `5` e "gruda" em 5. Mascarado por `@ts-nocheck`. |
| **C-13** | **Sincronização com entrega dupla** | `lib/sync.ts:61-71`: `broadcast()` faz `postMessage` **e** `localStorage.setItem('joias-<type>')`; `lib/sync.ts:47-58` re-despacha o evento `storage` nos mesmos listeners | Cada mutação chega 2× na outra aba. O handler `app.ts:674-683` faz `products: [...state.products, product]` **sem deduplicar** → produtos duplicados. `useSync.ts:13` deduplica, `app.ts` não. |
| **C-14** | **Handlers de sync inócuos** | `app.ts:684-701`: `set(state => ({ categories: get().categories }))` — atribui o estado atual a ele mesmo | Categorias, homepage, usuários, mídia, financeiro e settings **não** sincronizam. Só produtos "funcionam" (e com bug de duplicata). |
| **C-15** | **Poluição cumulativa de `localStorage` sem limpeza** | `lib/sync.ts:70` grava `joias-products:changed`, `joias-users:changed` etc. a cada mutação, para sempre | Consumo adicional permanente, sem limite nem TTL. |
| **C-16** | **Scripts de instalação referenciam `setup-admin.cjs` (inexistente)** | `start.bat:39`, `start.sh:38`, `README-INSTALACAO.md:55,77,80,115`, `.env.example:2` e o próprio `setup-admin.mjs:3`. Arquivo real: `setup-admin.mjs` | Em máquina limpa sem `.env`, `node setup-admin.cjs` → `MODULE_NOT_FOUND`. Primeira execução quebra. |
| **C-17** | **`npm run typecheck` documentado e inexistente** | `README-INSTALACAO.md:185,242` vs `package.json:6-11` | Verificação de tipos impossível pelo caminho documentado. |
| **C-18** | **Dois lockfiles** | `package-lock.json` (91 KB) e `pnpm-lock.yaml` (62 KB). `start.bat:53` usa `npm install` | Resolução de dependências não determinística. |
| **C-19** | **`.env` presente no pacote e não ignorado** | `.gitignore` (26 linhas) não menciona `.env`; `.env` existe com `VITE_ADMIN_PASSWORD_HASH` preenchido | Um `git init` + `git add .` publica o hash. Não há repositório git hoje (`fatal: not a git repository`) — sem histórico nem rollback. |
| **C-20** | **`setup-admin.mjs` imprime a senha em texto plano** | `setup-admin.mjs:71`, `:103` | Senha do admin no console e em logs. |
| **C-21** | **Alteração de senha do admin não persiste no build** | `AdminSettingsPage.tsx:113` grava `joias-admin-credentials` no `localStorage`; `app.ts:497-507` dá **prioridade** ao `.env` | "Alterar senha" reporta sucesso e é silenciosamente ignorado no próximo carregamento. |
| **C-22** | **11 arquivos com `@ts-nocheck`** | `stores/app.ts` (linhas 1 **e** 2 — indício de merge mal resolvido), 7 páginas admin, `OrdersPage.tsx`, `ProfilePage.tsx` | Todo o painel admin está fora da checagem de tipos. Causa-raiz de C-12. |
| **C-23** | **Nenhum teste automatizado** | Sem `*.test.*`, `*.spec.*`; sem `vitest`/`playwright` em `package.json` | Nenhuma regressão detectável. Nenhum gate de CI. |
| **C-24** | **Pedidos não existem como entidade** | `OrdersPage.tsx:51-100` = `MOCK_ORDERS` hardcoded; `CartPage.tsx:19-21` só abre WhatsApp; nenhum `createOrder` no store | Não há histórico de pedidos para cliente nem admin. `/meus-pedidos` é ficção. |
| **C-25** | **Mídia como data URL dentro do estado persistido** | `app.ts:86` (`MediaFile.dataUrl`), `app.ts:651` no `partialize`, `lib/image-utils.ts:78-88` (WebP 1920px q0.8 → base64) | Ver § Riscos de persistência. |
| **C-26** | **SEO apenas title/description em runtime** | `hooks/usePageMeta.ts:5-13` escreve somente `document.title` e `meta[name=description]`. `index.html:9-12` com placeholders `[NOME DA LOJA]`. `public/robots.txt` e `public/sitemap.xml` apontam para `https://app-five-alpha-53.vercel.app` hardcoded | Sitemap aponta para deploy que não é o modelo de entrega. Sem canonical, OG, JSON-LD nem SSR. |

---

### Problemas prováveis

| # | Problema | Base |
|---|---|---|
| **P-01** | **Estouro de quota de `localStorage` (≈5 MB)** | Mecanismo CONFIRMADO (`joias-app` guarda products + media base64 + users + finance + promotions). Ocorrência PROVÁVEL: `compressImage` gera WebP 1920px q0.8 (~150–400 KB binário → ~200–550 KB em base64). ~10 imagens ≈ 2–5 MB só de mídia. |
| **P-02** | **`QuotaExceededError` sem tratamento** | `app.ts:288,300,...` chamam `set`; o middleware `persist` grava de forma síncrona. Sem `try/catch`, o estado em memória e o persistido divergem silenciosamente. |
| **P-03** | **Race de hidratação causando redirect incorreto** | `AuthLayout`/`ProtectedRoute`/`RequireAuthOrRegister` restauram a sessão em `useEffect` (`ProtectedRoute.tsx:56-65`). No primeiro render `auth.user === null` → `Navigate` dispara **antes** do efeito. `RequireAuthOrRegister` redireciona para `/register` incondicionalmente quando `!auth.user`. |
| **P-04** | **`deleteUser` protege só `id === 'admin'`** | `app.ts:535`. O segundo admin tem `id: 'admin2'` (`app.ts:218`) → deletável. `onRehydrateStorage` (`app.ts:669-673`) reinsere admins ausentes por **e-mail**, tornando a deleção inconsistente. |
| **P-05** | **`updateUser` sem verificação de papel** | `app.ts:527-538`. Não há guarda impedindo `role: 'admin'` no payload. |
| **P-06** | **Upload sem validação de conteúdo real** | `lib/image-utils.ts:16-29` valida apenas `File.type` (forjável) e tamanho; aceita `image/gif`. Sem magic bytes, sem renomeação, sem CSP. |
| **P-07** | **`lib/crypto.ts` expõe `signJWT`/`verifyJWT` no bundle** | `lib/crypto.ts:31-69`. Sem consumidores (grep). Funções de assinatura JWT no cliente, com segredo vindo do ambiente do navegador. |
| **P-08** | **Assinatura com spread sobre typed array** | `lib/crypto.ts:44` — `String.fromCharCode(...new Uint8Array(signature))` pode estourar a pilha. Código morto. |
| **P-09** | **28 chamadas de `useAppStore()` sem seletor** | `AdminLayout:30`, `ProtectedRoute` ×4, `ProductPage:71`, `CatalogPage:36`, todas as páginas admin. Cada mutação de **qualquer** slice re-renderiza todas. `ProductPage` re-renderiza a cada `broadcast` de mídia/estoque. |
| **P-10** | **Alteração de senha do cliente sem validação server-side** | `ProfilePage.tsx:120-121` grava novo hash no array `users` local. Não há servidor. |
| **P-11** | **Node 18 declarado é incompatível com as dependências** | `README-INSTALACAO.md:11` vs `vite ^8.2.1` / `typescript ~6.0.2` (exigem Node ≥20.19 / ≥22.12). |
| **P-12** | **Binding do rolldown só para win32-x64** | `package.json:30`. `start.sh` é distribuído para macOS/Linux. |
| **P-13** | **Chunk `three` de 912 KB** | `dist/assets/three-iMpp3qSX.js`. |
| **P-14** | **Logout não propaga entre abas** | `AdminLayout.tsx:44-48` e `ProfilePage.tsx:177-180` removem as chaves sem emitir `auth:changed`. Outras abas permanecem autenticadas. |
| **P-15** | **Registr com e-mail de admin duplica conflito** | `RegisterPage` → `app.ts:419-420` só checa duplicidade no array `users`, mas `admin@gmail.com` já existe como admin hardcoded. O login resultante falha em `app.ts:451-452` (`role !== 'user'`). |

---

### Código legado

Análise de alcançabilidade a partir de `src/main.tsx`: **98 arquivos, 94 alcançáveis, 4 órfãos** (número corrigido na FASE 0 — ver nota de método abaixo).

| Arquivo | Evidência | Peso |
|---|---|---|
| `src/stores/auth.ts` | `useAuthStore` aparece **apenas** na própria declaração (1 match em `src/`) | 141 linhas. Auth paralelo, `hashPassword` djb2 de 32 bits (`hash = ((hash<<5)-hash)+char`) com colisão trivial, e `localStorage['joias-users']` separado |
| `src/stores/admin.ts` | `useAdminStore` idem, 1 match. Importa `@/data/products` e `@/types` mas não é importado | 170 linhas. Contém `DEFAULT_CREDENTIALS = admin@gmail.com / 123admin` hardcoded. Define a chave `joias-admin-credentials`, que o código **vivo** ainda lê em `app.ts:484` |
| `src/stores/finance.ts` | `useFinanceStore` sem consumidor. A versão viva está em `app.ts:559-590` | 103 linhas. Financeiro duplicado |
| `src/pages/AdminLoginPage.tsx` | Não está em `App.tsx` (rotas admin começam em `/admin` sob `AdminRoute`). Usa `useAdminStore` (morto) | 7,4 KB de tela de login órfã, com lógica de admin paralela |
| `src/components/three/ProductScene.tsx` | **NÃO é órfão — CORREÇÃO DA FASE 0.** Importado por `lazy(() => import('./ProductScene'))` em `Product3DSection.tsx:24`, renderizado em `:144`. `Product3DSection` é alcançável via `HomePage.tsx:8,24` e `ProductPage.tsx:33,251` | Cena 3D completa com geometria procedural por subcategoria. Chunk `ProductScene` emitido no build |
| `src/components/three/HeroScene.tsx` | **NÃO é órfão — CORREÇÃO DA FASE 0.** Importado por `lazy(() => import('./HeroScene'))` em `GoldRing3D.tsx:4`, renderizado em `:14`. `GoldRing3D` é importado por `Hero.tsx:6`, usado em `:124` | 3,6 KB. Chunk `HeroScene` emitido no build |

**Método corrigido:** a análise original procurou apenas `import { X } from`. Imports dinâmicos via `lazy(() => import(...))` **não** aparecem nessa busca. Varredura completa de `src/` encontrou apenas 3 imports dinâmicos: `SyncProvider.tsx:12`, `GoldRing3D.tsx:4`, `Product3DSection.tsx:24`. Os dois últimos tornam `HeroScene` e `ProductScene` alcançáveis. Os 4 órfãos restantes foram reconfirmados com essa varredura.

**Outras sobras:**

- `src/lib/crypto.ts:31-73` — `signJWT` e `verifyJWT` **nunca** usados. `generateToken` é usado (`app.ts:440,456,473,489,509`).
- `zod ^4.4.3` em `package.json:26` — **nenhuma importação** em `src/`. Dependência declarada e não usada.
- `hooks/useSync.ts:130-143` (`handleFinanceChange`) e `:152-167` (`handlePromotionsChange`) — registrados, mas `app.ts` não emite de forma útil (C-14).
- `src/components/three/GoldRing3D.tsx` — alcançável via `Hero.tsx`, mas o 3D do hero é um anel genérico, não vinculado a produto.
- `src/utils/placeholder.ts` (`isPlaceholderValue`) — usado por `ProductInfoPanel.tsx` e `ProductPage.tsx`. Legítimo.
- **Hash de senha duplicado 3×:** `stores/auth.ts:24` (djb2 32 bits), `stores/admin.ts:38` (idêntico), `stores/app.ts` via `lib/crypto.ts` (PBKDF2). Dois dos três são algoritmo fraco.

---

### Riscos de segurança

**Severidade: CRÍTICA. Nenhum item abaixo é melhoria — são bloqueadores de produção.**

#### 1. Bypass de admin por `localStorage` (C-01)

*Causa:* `auth` não é persistido; o guard reidrata de `localStorage['joias-auth-user']` e confia no campo `role`.

*Impacto:* qualquer visitante anônimo obtém o painel completo — CRUD de produtos, usuários, mídia, promoções, estoque, configurações e o botão de reset que apaga tudo. Uma linha no console:

```js
localStorage['joias-auth-user'] = '{"id":"x","email":"a@b.c","role":"admin"}';
localStorage['joias-auth-token'] = 'x';
location.reload();
```

#### 2. Credenciais padrão no código, confirmadas válidas (C-02)

*Causa:* hashes PBKDF2 embutidos em `app.ts:203-226`, com `onRehydrateStorage` reinserindo.

*Impacto:* `admin@admin.com / admin123` e `admin@gmail.com / admin123`. Verificado por cálculo. Trocar o `.env` **não** desativa — `loginAdmin` consulta `users[]` primeiro. Estão no repositório distribuído e no bundle.

#### 3. Cadeia completa de exposição de credenciais (C-03 + C-04 + C-05)

- Hash do admin no bundle público (`VITE_ADMIN_PASSWORD_HASH`)
- Hash e salt de **todos** os clientes em `localStorage['joias-app'].state.users[]`
- Cópia redundante em `localStorage['joias-auth-user']`
- Comparação feita no cliente, onde o algoritmo é legível

*Impacto:* não há sigilo de senha em repouso nem em trânsito. `docs/adimim.md:307-321` ("Não expor credenciais no frontend") é violado em 4 pontos.

#### 4. `.env` fora do `.gitignore`, sem git (C-19)

*Impacto:* o primeiro `git init` publica o hash. Sem histórico, qualquer erro de refatoração é irreversível.

#### 5. Servidor exposto em `--host` sem TLS (P-11, `start.bat:90`)

*Impacto:* qualquer dispositivo da LAN aberta acessa `/admin`. `README-INSTALACAO.md:143` recomenda Nginx + Let's Encrypt, mas como opcional e manual. O caminho padrão é HTTP aberto.

#### 6. Ausência de rate limiting / lockout

`loginAdmin` e `loginUser` (`app.ts:450-521`) aceitam tentativas ilimitadas. Irrelevante enquanto C-02 existir; crítico assim que for corrigido.

#### 7. "Alterar senha" é no-op (C-21)

*Impacto:* falsa sensação de segurança.

#### 8. Sem CSP e sem headers de segurança

`vercel.json` define apenas `Cache-Control`. Sem `Content-Security-Policy`, `X-Frame-Options` ou `Referrer-Policy`. *Impacto:* sem mitigação de XSS.

#### 9. Upload sem validação de conteúdo (P-06)

*Impacto:* baixo isoladamente, mas combinado com P-01 é vetor de negação de serviço via quota.

---

### Riscos de persistência

| Risco | Causa | Impacto |
|---|---|---|
| **Teto de ~5 MB (P-01/P-02)** | `joias-app` = products + categories + homepage + users + media (base64, +33% vs binário) + finance + promotions + stockMovements + storeConfig num único blob JSON | Ao estourar, `persist` lança e o admin **perde a gravação** sem aviso. Com 18 produtos e ~10 fotos WebP 1920px, a margem é de poucos uploads. |
| **Sem fronteira de usuário (C-24, C-03)** | `users` no `localStorage` do navegador | "Cadastro" não é conta: é formulário local. O cliente que cadastrou no desktop não existe no celular. O admin **nunca** vê clientes de outros navegadores. `AdminUsersPage` mostra apenas usuários daquele navegador. |
| **Perda total sem backup** | Backup manual em JSON (`AdminSettingsPage.tsx:144-150`) lê `useAppStore.getState()` | Se o navegador for limpo, o perfil anônimo forçado, ou `dist` reinstalado, **todo o catálogo, estoque, promoções e clientes desaparecem**. |
| **Split-brain (C-07/C-08/C-09/C-11)** | 4 entidades com fonte dupla | O admin edita A, o cliente vê B. Determinístico, não intermitente. Especialmente grave em **preço e estoque**. |
| **Broadcast como "sincronização" (C-13/C-14/C-15)** | `localStorage` + `BroadcastChannel` | Só funciona entre abas do mesmo navegador. No modelo de rede local, admin e visitante estão em navegadores distintos → sincronização **inexistente**. |
| **Relógio e ID frágeis** | `generateId` = `Date.now().toString(36) + Math.random()` (`app.ts:194-196`); `updatedAt` = `new Date().toISOString()` | Colisão de ID plausível em criação em massa; ordenação "Novidades" (`FeaturedProducts.tsx:10`, `data/products.ts:50`) depende do relógio do cliente. |
| **Estado sem versionamento** | Não há `schemaVersion` no estado persistido | Mudar o formato de `Product`/`MediaFile` e reabrir o navegador produz estado corrompido sem migração. `resetToDefaults()` é a única saída, e **apaga tudo**. |

---

### Riscos de sincronização

**A sincronização atual é intra-navegador e está quebrada em 3 frentes.**

```
aba ADMIN  ──broadcast()──►  BroadcastChannel('joias-sync')  ──►  outra aba do MESMO navegador
                             └─► localStorage['joias-products:changed']
                                     └─► evento 'storage' ──►  MESMOS listeners (2ª entrega)

celular do cliente  ──✗──────────✗──────────✗   (origem, perfil e processo diferentes)
```

1. **Escopo incorreto — CONFIRMADO.** `BroadcastChannel` e `storage` são por *origin + profile + processo*. `README-INSTALACAO.md:97-106` instrui o uso em rede local, onde o modelo está errado por construção.
2. **Entrega dupla — CONFIRMADO (C-13).** `lib/sync.ts:69-70` posta no canal **e** escreve no `localStorage`; `lib/sync.ts:47-58` re-despacha. `app.ts:676` (`add` sem verificação) duplica produtos. Existem **duas implementações concorrentes** do mesmo contrato: `useSync.ts:13` deduplica, `app.ts` não.
3. **Handlers inócuos — CONFIRMADO (C-14).** 6 dos 8 `subscribe` em `app.ts:684-701` são `set(state => ({ x: get().x }))`.
4. **`requestFullSync` não sincroniza — CONFIRMADO.** `SyncProvider.tsx:9-20` dispara ao voltar a aba; `lib/sync.ts:88-90` emite `full:sync` com payload `{tabId, ts}`; o único handler (`useSync.ts:169-173`) só age se `payload.action === 'reset'`. **Não há re-leitura de estado.** A "sincronização completa" é um no-op.
5. **Logout não propaga — PROVÁVEL (P-14).** `AdminLayout.tsx:44-48` e `ProfilePage.tsx:177-180` removem as chaves sem emitir evento.
6. **`app.ts:707` `const get = useAppStore.getState`** — verificado: `get()` retorna o estado **atual** (a referência da função é estável). Não é bug, mas é código enganoso e frágil.

**Conclusão:** o mecanismo **não pode ser mantido** para sincronização admin↔cliente. É legítimo apenas para estado puramente local de UI (drawer do carrinho, aba ativa, menu aberto).

---

### Modelo arquitetural recomendado

**Antes de propor:** o modelo atual não é "um app sem backend por descuido" — ele é **coerente** com `plan/PLANO-REBUILD.md:224-237` (aplicativo desktop-local para o comprador). O problema é que é **incoerente** com `docs/adimim.md:258-303` (sincronização instantânea, fonte única, auth segura). Os dois documentos são incompatíveis e ambos estão no repositório. A contradição precisa ser resolvida pelo proprietário (D-02).

Sob essa premissa, o modelo mínimo que preserva o frontend:

```
┌─────────────────────────────── NAVEGADOR ────────────────────────────────┐
│  React SPA (inalterada)   →   camada de acesso a dados (NOVO, único I/O) │
│  Zustand (mesma API)      →   local (IndexedDB)  |  api (HTTP + SSE)     │
└───────────────┬───────────────────────────────────┬─────────────────────┘
                │ dados de UI / sessão               │ entidades de negócio
                ▼ (nunca sai do dispositivo)         ▼
        localStorage / IndexedDB            ┌────────────────────────────┐
        carrinho · favoritos · recent      │ API Node (localhost:3001)   │
        tema · busca recente · rascunho    │ /api/*  +  SSE /api/events  │
                                           └────┬───────────────┬───────┘
                                                ▼               ▼
                                        SQLite (WAL)    disco ./data/uploads
                                      (better-sqlite3)   (ou S3 / Vercel Blob)
                                                ▲
                                                │ MESMA máquina do comprador
```

#### Princípios que decidem a ordem

1. **Uma camada de acesso a dados, não um store novo.** O `useAppStore` continua existindo com a mesma assinatura (`products`, `addProduct`, `loginUser`, …). Só a *origem* dos dados muda. Nenhum componente muda. Esta é a peça que responde à pergunta 15.
2. **Adaptador local e adaptador API implementam a mesma interface.** Durante a transição ambos coexistem; o seletor é uma flag (`VITE_DATA_SOURCE=local|api`). Permite entregar a loja funcionando **antes** do backend existir e religá-lo depois sem tocar em UI.
3. **Autorização decidida no servidor.** O guard de rota no cliente continua existindo — é UX. A autoridade é `401/403` da API. Um `role` no `localStorage` deixa de valer.
4. **Uma sessão, um canal.** SSE (não WebSocket) basta: o fluxo é unidirecional e é nativo de `EventSource`, sem dependência. Reavaliar WebSocket só se surgir necessidade real de envio bidirecional.
5. **Argon2id ou bcrypt no servidor, nunca PBKDF2 no cliente.** O hash **nunca** atravessa a fronteira HTTP.
6. **Imagens em disco ou object storage, não base64.** O cliente recebe URL; o banco guarda metadados.

---

### Dados que devem permanecer locais

| Dado | Chave atual | Justificativa |
|---|---|---|
| Carrinho | `joias-cart` (`stores/cart.ts:60`) | Não é dado comercial. Deve sobreviver a logout. Backend só como "carrinho abandonado", opcional. |
| Favoritos | `joias-favorites` (`stores/favorites.ts:25`) | Preferência individual. Backend só como *sync* entre dispositivos do mesmo cliente. |
| Vistos recentemente | `joias-recent-products` (`stores/recent.ts:18`) | Puramente local. |
| Tema claro/escuro | `joias-theme` (`stores/theme.ts:11`) | UI. |
| Busca recente | `joias-recent-searches` (`SearchOverlay.tsx:32,78,81`) | UI. |
| Drawer, sidebar, quick-view | `useAppStore.ui`, `stores/quickView` | Efêmero. |
| Pré-visualização de upload | memória + `blob:` URL | Precisa ser descartável. |
| Rascunho de checkout | `sessionStorage` | Deve morrer ao fechar a aba. |

**Total local: ~4–6 KB.** Essa é a linha de base. Tudo que está em `joias-app` hoje não deveria estar ali.

---

### Dados que devem ir para backend

| Entidade | Onde está hoje | Por que obrigatoriamente backend |
|---|---|---|
| **Credenciais de usuário** | `joias-app.state.users[].passwordHash` | Sigilo de senha. Um hash em `localStorage` é um hash vazado. Sem exceção. |
| **Sessões** | `joias-auth-token` = `tk_` + `Date.now()` | Token sem issuer, sem expiração, não revogável, não verificável. Não é uma sessão. |
| **Papéis e permissões** | `User.role` no cliente | Autorização é decisão de servidor. `role` no cliente é rótulo, não controle. |
| **Produtos e variantes** | `data/products.ts` **e** `joias-app.state.products` | Preço e disponibilidade são dados comerciais. Cliente não pode ser fonte de preço. |
| **Estoque** | `product.stock` (cliente) | Overselling por construção: qualquer um edita o próprio navegador. Precisa de transação no servidor. |
| **Imagens / binários** | `MediaFile.dataUrl` | Volume, quota, custo de backup, CDN, `Cache-Control`. |
| **Categorias e navegação** | `config/navigation.ts` **e** `store.categories` | Taxonomia é dado de negócio. |
| **Pedidos** | **inexistente** (`MOCK_ORDERS`) | Registro fiscal/comercial. Id sequencial, imutável, transação com estoque, número para o comprador. |
| **Financeiro** | `store.finance` | Não é dado de vitrine. Servidor, com trilha de auditoria. |
| **Configurações da loja** | `config/store.ts` **e** `store.storeConfig` | Fonte única, editável, servida. |
| **Homepage** | `store.homepage` (ignorado pelo storefront) | Mesmo motivo. |
| **Cupons e `usedCount`** | `store.promotions` | `usedCount` é contador transacional. Validar cupom no cliente é validar errado. |
| **Avaliações** | `joias-reviews` | Se públicas, precisam de moderação e servidor. |
| **Log de auditoria** | **inexistente** | Quem alterou preço/estoque, quando, de onde. |

**Fora de ambos (build-time):** `VITE_STORE_NAME`, `VITE_STORE_WHATSAPP`, `VITE_STORE_INSTAGRAM`, `VITE_STORE_EMAIL` — hoje declarados no `.env` e **nunca lidos**. Ou viram `storeConfig` no backend, ou passam a ser `import.meta.env` de fato. Hoje são lixo.

---

### Migração sugerida

Fases ordenadas por risco crescente. **Não pule fases.**

#### Fase 0 — Preservar (não altera comportamento)

1. `git init` + primeiro commit **antes de qualquer mudança**. Sem isso, tudo é irreversível.
2. Adicionar `.env`, `*.local`, `backup*/` ao `.gitignore` (C-19).
3. Exportar o snapshot atual de `localStorage` para JSON (`AdminSettings → Exportar`) e guardar fora do navegador. É o único backup que existe.
4. Remover do pacote distribuído o `.env` real; entregar apenas `.env.example`.

#### Fase 1 — Corrigir os bloqueadores de segurança

5. Apagar `DEFAULT_ADMIN_USER` e `DEFAULT_ADMIN_USER_2` (`app.ts:202-226`) e o bloco de reinserção (`app.ts:668-673`). **CONFIRMADO:** enquanto isso existir, nenhuma configuração de segurança funciona.
6. Apagar `signJWT`/`verifyJWT` de `lib/crypto.ts` (P-07/P-08) e a dependência `zod` não usada.
7. Apagar os 4 órfãos. Nenhum consumidor — verificado por grafo, incluindo imports dinâmicos.
8. Corrigir C-16 (`setup-admin.cjs` → `.mjs` em 6 lugares) e C-17 (criar `typecheck`).
9. Remover um lockfile (C-18); declarar `engines.node` coerente com Vite 8 (P-11); corrigir `optionalDependencies` (P-12).
10. **Validar build limpo** (`npm ci && npm run typecheck && npm run lint && npm run build`). Item ainda aberto do briefing; `node_modules` não existe.

#### Fase 2 — Eliminar o split-brain

11. `ProductPage.tsx:70` e `SearchOverlay.tsx` passam a ler `useAppStore().products`. `data/products.ts` vira **seed** de primeira execução, não fonte de leitura. (C-07)
12. `CategoriesSection`, `Header`, `MobileMenu`, `SearchOverlay`, `CatalogPage` passam a ler `useAppStore().categories`; `config/navigation.ts` vira seed. (C-08)
13. `config/store.ts` deixa de ser importado por ~20 componentes; todos passam a ler `storeConfig`. (C-09) — `WHATSAPP_NUMBER` e `HAS_WHATSAPP` viram seletores derivados (C-10).
14. `HomePage` passa a renderizar a partir de `store.homepage.sections`. (C-11)
15. Remover `@ts-nocheck` de `stores/app.ts` e das 7 páginas admin, **corrigindo os erros revelados** — começando por `lowStockThreshold` (C-12), que é bug de usuário hoje. (C-22)

#### Fase 3 — Corrigir a sincronização

16. Escolher **um** mecanismo. `broadcast()` **ou** canal **ou** storage — não os três (C-13).
17. Implementar `requestFullSync` de verdade: reidratar do storage/IndexedDB, não emitir no-op.
18. Tornar funcionais os handlers de `app.ts:684-701` ou removê-los (C-14).
19. Parar de gravar `joias-<type>` no `localStorage` (C-15).
20. Deduplicar `add` no subscriber de `products:changed` (`app.ts:676`).

#### Fase 4 — Camada de dados (ponto de virada)

21. Criar `src/data/` com **um** contrato (`CatalogRepository`, `AuthRepository`, `MediaRepository`, `OrderRepository`, `SettingsRepository`) e **duas** implementações: `local` (IndexedDB) e `api` (fetch).
22. `useAppStore` passa a ser um *cache* populado pelo repositório, mantendo a API pública. **Nenhum componente muda.** A partir daqui, trocar `local`→`api` é uma flag.
23. Migrar `media` para IndexedDB **imediatamente**, mesmo sem backend: elimina C-25 e P-01/P-02 sem esperar a Fase 5. É o alívio de maior impacto isolado.
24. Introduzir `schemaVersion` no estado persistido, com migração.

#### Fase 5 — Backend local

25. `server/` — Node + SQLite (`better-sqlite3`, WAL) + rotas em `/api`. Mesmo processo do `vite preview` ou porta própria; `start.bat` inicia os dois.
26. Migrar autenticação: hash **no servidor** (argon2id/bcrypt), sessão em cookie `HttpOnly` + `SameSite=Lax` ou token opaco curto. Remover `VITE_ADMIN_*` do bundle (C-05). `setup-admin.mjs` passa a criar o admin no banco, imprimindo a senha **uma vez**.
27. SSE em `/api/events` substituindo o BroadcastChannel para propagação admin→cliente. **Manter BroadcastChannel apenas para estado de UI local.**
28. Migrar mídia: upload multipart → `./data/uploads/<hash>.webp`, servido com `Cache-Control: immutable`; banco guarda metadados.
29. Implementar `POST /api/orders` transacional (debita estoque, grava pedido, incrementa `usedCount` de cupom) e ligar `/meus-pedidos` a isso (C-24).
30. `vercel.json` deixa de fazer sentido no modelo local. Manter apenas se houver decisão de nuvem.

#### Fase 6 — Melhorias

31. SEO: com backend, `sitemap.xml` gerado do catálogo real, canonical, OG, JSON-LD `Product` (C-26). Enquanto for SPA local, SEO é **sem objeto** — crawlers não executam JS e a home exige login (C-06).
32. Testes: unitário no repositório, integração na API, e2e no fluxo `admin edita preço → cliente vê preço` — o cenário que hoje não funciona.

---

### Arquivos afetados

#### Remover com segurança (verificado: 0 importadores, incluindo imports dinâmicos)

```
src/stores/auth.ts
src/stores/admin.ts
src/stores/finance.ts
src/pages/AdminLoginPage.tsx
```

> **NÃO remover** `src/components/three/ProductScene.tsx` nem `src/components/three/HeroScene.tsx`.
> A versão anterior deste documento os listava aqui por engano: ambos são alcançáveis
> via `lazy(() => import(...))` em `Product3DSection.tsx:24` e `GoldRing3D.tsx:4`.
> O build da FASE 0 emitiu chunks para os dois, confirmando.

> ⚠️ **Ressalva:** `stores/admin.ts` é a origem da chave `joias-admin-credentials` que `app.ts:484` ainda lê. Verificar se existem dados reais nessa chave antes do cut. — **DESCONHECIDO:** existe instalação em uso?

#### Alterar — Fase 1 (segurança e configuração)

```
src/stores/app.ts                       # C-02, C-05, C-12, C-13, C-14, C-21
src/lib/crypto.ts                       # P-07, P-08
src/pages/admin/AdminSettingsPage.tsx   # C-21
src/pages/LoginPage.tsx                 # C-02, C-05
setup-admin.mjs                         # C-16, C-20
start.bat / start.sh                    # C-16, C-19
.env.example                            # C-16, remover VITE_STORE_* mortos
.gitignore                              # C-19
package.json                            # C-17, C-18, P-11, P-12, remover zod
README-INSTALACAO.md                    # C-16, C-17, P-11
index.html                              # C-26
public/robots.txt, public/sitemap.xml   # C-26, domínio errado
```

#### Alterar — Fase 2 (fonte única)

```
src/pages/ProductPage.tsx                     # C-07
src/components/layout/SearchOverlay.tsx       # C-07
src/pages/CatalogPage.tsx                     # C-08, P-09
src/components/home/CategoriesSection.tsx     # C-08
src/components/home/FeaturedProducts.tsx      # P-09
src/components/layout/Header.tsx              # C-08
src/components/layout/MobileMenu.tsx           # C-08
src/pages/HomePage.tsx                        # C-11
src/config/store.ts → seed                    # C-09
src/utils/whatsapp.ts                         # C-10
src/components/layout/Layout.tsx              # C-10
src/pages/admin/AdminCategoriesPage.tsx       # remover @ts-nocheck
src/pages/admin/AdminProductsPage.tsx         # C-12 + remover @ts-nocheck
src/pages/admin/AdminProductFormPage.tsx     # C-12 + remover @ts-nocheck
src/pages/admin/AdminStockPage.tsx            # C-12 + remover @ts-nocheck
src/pages/admin/AdminMediaPage.tsx            # remover @ts-nocheck
src/pages/admin/AdminHomepagePage.tsx         # remover @ts-nocheck
src/pages/admin/AdminPromotionsPage.tsx       # remover @ts-nocheck
src/pages/admin/AdminUsersPage.tsx            # P-04 + remover @ts-nocheck
src/pages/OrdersPage.tsx                      # remover @ts-nocheck
src/pages/ProfilePage.tsx                     # remover @ts-nocheck
```

#### Alterar — Fase 3 (sincronização)

```
src/lib/sync.ts                            # C-13, C-15, full:sync real
src/hooks/useSync.ts                       # unificar com app.ts
src/components/providers/SyncProvider.tsx
src/stores/app.ts                          # subscribers
src/components/admin/AdminLayout.tsx       # propagar logout
```

#### Novos — Fases 4 e 5

```
src/data/contract.ts
src/data/local/*.ts
src/data/api/*.ts
src/db/schema.sql
server/index.ts
server/routes/*.ts
docs/ARCHITECTURE.md
docs/API.md
docs/MIGRATION.md
```

---

### Ordem de execução

| # | Passo | Risco | Reversível | Pré-requisito |
|---|---|---|---|---|
| 0 | **Resolver D-01 (§ Informações)** | — | — | **bloqueante para 25+** |
| 1 | `git init` + commit + `.gitignore` + snapshot JSON | Baixo | Sim | — |
| 2 | Build limpo: `npm ci && typecheck && lint && build` | Baixo | Sim | 1 |
| 3 | Corrigir `setup-admin.cjs`→`.mjs`, lockfile, `engines` | Baixo | Sim | 2 |
| 4 | **Remover admins hardcoded** (C-02) | Médio* | Sim | 1 |
| 5 | Remover órfãos + `zod` + JWT | Baixo | Sim | 4 |
| 6 | Corrigir C-10 (WhatsApp) e placeholders de marca | Baixo | Sim | 1 |
| 7 | Migrar `media` → IndexedDB (alivia C-25, P-01) | Médio | Sim | 1 |
| 8 | Unificar sync: um mecanismo, handlers reais, dedupe | Médio | Sim | 7 |
| 9 | **Fonte única** produtos/categorias/config/homepage | **Alto** | Parcial | 4, 5, 8 |
| 10 | Remover `@ts-nocheck` (11 arquivos) | Médio | Sim | 9 |
| 11 | Camada `src/data/` + adaptador `local` | Médio | Sim | 9, 10 |
| 12 | Backend local + SQLite + auth no servidor | **Alto** | Sim | 11, D-01 |
| 13 | SSE + migração de mídia para disco | Alto | Sim | 12 |
| 14 | `POST /api/orders` transacional | Alto | Sim | 12, 13 |
| 15 | SEO real (depende de 12 + decisão de domínio) | Baixo | Sim | 12 |
| 16 | Testes automatizados + gate de CI | Baixo | Sim | 11 |

\* O passo 4 tem risco **operacional**, não técnico: se já existe instalação em produção usando `admin@admin.com/admin123`, remover quebra o acesso e exige rotação de credencial. — **DESCONHECIDO:** existe instalação em uso?

**Sequenciamento não negociável:**

- **11 antes de 12.** É o que garante a resposta à pergunta 15 — sem 11, o passo 12 exige reescrever o frontend.
- **9 antes de 11.** Senão a camada de dados precisa suportar duas fontes desde o início.

---

### Informações que ainda faltam

#### Bloqueantes — sem essas respostas, o backend é especulativo

| # | Pergunta | Por que bloqueia |
|---|---|---|
| **D-01** | **O sistema é instalado no PC do comprador (modelo `README-INSTALACAO.md`) ou hospedado (modelo `vercel.json`)?** `docs/adimim.md:286` deixa "servidor local ou API" em aberto | Define **tudo**: SQLite local vs Postgres hospedado, SSE vs polling, `http://SEU-IP` vs domínio, e se SEO é sequer aplicável |
| **D-02** | **`docs/adimim.md:258-286` (sincronização instantânea, WebSocket/SSE, fonte única) é requisito real ou herança de template?** | Se real, backend é obrigatório. Se herança, o modelo local pode ser declarado aceitável e o escopo cai drasticamente |
| **D-03** | **Existe instalação em produção hoje? Quantas? Qual navegador e dispositivo usa o admin?** | Condiciona os passos 4 e 7 e a estratégia de migração de dados |
| **D-04** | **Os dados de `localStorage` de alguma instalação precisam ser preservados?** | Sem resposta, deletar `joias-admin-credentials` pode perder credenciais |
| **D-05** | **Qual é o processo de venda?** Só WhatsApp, ou haverá gateway de pagamento? | Se houver pagamento, `orders` + `stock` + `promotions.usedCount` viram transacionais **imediatamente** (passo 14 deixa de ser opcional) |
| **D-06** | **Quantos SKUs realisticamente?** 18 (seed) ou 500+? | Decide paginação, se `products` cabe em memória, e se a busca vai para o banco |
| **D-07** | **As imagens serão próprias ou seguem no Unsplash?** `data/images.ts` usa `images.unsplash.com` com IDs fixos | Fotos próprias → 50–300 MB em disco → muda a decisão de storage |
| **D-08** | **Quantos administradores? Precisa de mais de um papel (ex.: editor vs dono)?** | `User.role` hoje é binário (`'user' \| 'admin'`) |
| **D-09** | **Financeiro (`store.finance`) é usado de verdade ou é demo?** `AdminDashboardPage` já mostra lucro | Se real, é dado sensível com exigência fiscal |
| **D-10** | **HTTPS é obrigatório?** O modelo LAN expõe HTTP aberto na porta 3000 | Se a venda é para consumidor final, HTTPS é inegociável e `start.bat` como está não serve |
| **D-11** | **Prazo e orçamento?** | Determina se o caminho é Fase 0–3 (remover blockers) ou Fase 0–5 (comercial real) |
| **D-12** | **`dist/` foi publicado em algum lugar?** O sitemap referencia `app-five-alpha-53.vercel.app` | Se sim, há uma versão pública com `admin@admin.com/admin123` e bypass de admin no ar |

**Nice-to-have:** política de privacidade real (LGPD) — o PRD e a `PolicyPage` mencionam, mas com dados no `localStorage` do navegador a base legal é frágil.

---

### Critérios para considerar a arquitetura estabilizada

#### Segurança (todos devem estar resolvidos)

- [ ] `localStorage['joias-app']` **não** contém nenhum `passwordHash` — verificável com 1 linha no console
- [ ] `localStorage` **não** contém `joias-auth-user`, `joias-users`, `joias-admin-credentials`
- [ ] `src/stores/app.ts` **não** contém hash de senha — `grep -rE 'PBKDF2\$' src/` → 0 resultados
- [ ] O bundle **não** contém `VITE_ADMIN_PASSWORD_HASH` — `grep VITE_ADMIN dist/assets/*.js` → 0 resultados
- [ ] Escrever `role:"admin"` no `localStorage` **não** concede acesso a `/admin` — com teste automatizado
- [ ] `admin@admin.com / admin123` e `admin@gmail.com / admin123` **não** autenticam
- [ ] Trocar a senha do admin **sobrevive** a um rebuild (C-21 resolvido)
- [ ] Existe rate limiting no endpoint de login
- [ ] `.env` no `.gitignore`; nenhum segredo no histórico git
- [ ] `README-INSTALACAO.md` documenta HTTPS como obrigatório, ou o launcher só expõe `localhost`

#### Integridade de dados (fonte única)

- [ ] Existe **exatamente uma** fonte para produtos, categorias, config e homepage — grep confirma: cada entidade lida de 1 lugar
- [ ] `data/products.ts` e `config/navigation.ts` são **seed**, nunca lidos em runtime por componente
- [ ] Alterar preço em `/admin/produtos` reflete em `/produto/:slug` **e** no card do catálogo, sem reload — com teste automatizado
- [ ] Editar categorias no admin muda o menu do storefront
- [ ] Editar a config da loja no admin muda header, footer, checkout e QR code
- [ ] O editor de homepage altera de fato a home
- [ ] `lowStockThreshold` configurado no admin é respeitado em estoque, produtos e dashboard (C-12)

#### Persistência e sincronização

- [ ] Com 200 produtos e 300 imagens, o app opera sem `QuotaExceededError`
- [ ] `broadcast` não duplica entidades — um `add` = 1 item
- [ ] `requestFullSync` reidrata de verdade
- [ ] Nenhum handler de sync é no-op
- [ ] Troca de aba reidrata estado consistente
- [ ] Troca de **dispositivo** (celular ↔ desktop) reflete alterações — **depende de D-01/D-02**
- [ ] Export → reset → import restaura 100% do estado
- [ ] `schemaVersion` presente e com migração testada

#### Engenharia

- [ ] `npm ci && npm run typecheck && npm run lint && npm run build` em máquina limpa, na versão de Node documentada → 0 erros, **executado de fato** (hoje nunca foi — `node_modules` inexistente)
- [ ] `start.bat` e `start.sh` executam do zero sem intervenção manual
- [ ] Zero `@ts-nocheck` em `src/`
- [ ] Zero dependência declarada e não usada
- [ ] Um lockfile apenas; `engines.node` correto
- [ ] Nenhum arquivo órfão — grafo 100% alcançável a partir de `main.tsx`

#### Comercial (depende de D-01 / D-05)

- [ ] Existe entidade `Order` persistida, criada por fluxo de checkout real
- [ ] Estoque debita em transação; não é possível oversell
- [ ] Cupom valida no servidor com `usedCount` transacional
- [ ] Hash de senha no servidor com algoritmo de produção (argon2id ou bcrypt)
- [ ] Backup do banco automatizado e **testado** (restaurar em ambiente limpo)
- [ ] Uploads validados por conteúdo, não por `File.type`

#### Não é critério de estabilidade

Lighthouse, JSON-LD, OG tags, WebGL. São *melhorias* e nenhuma deve atrasar os itens acima.

SEO, em particular, é **incompatível** com o modelo local single-origin. Se D-01 for "instalação local", SEO sai do escopo **por decisão**, não por falha técnica.

---

## Resumo executivo

O projeto é um SPA bem construído visualmente, com 92 módulos funcionais e uma base de UI consistente — mas **não possui backend, e a autenticação atual é contourável por qualquer visitante com uma linha no console**. O painel administrativo grava em `localStorage`, o que significa que o admin controla apenas o próprio navegador: clientes em outros dispositivos veem um catálogo vazio e diferente.

Além disso, **7 das 9 entidades de negócio estão divididas entre duas fontes ou não existem** (produtos, categorias, config, homepage, pedidos, estoque, mídia). O admin believe que salvou; o cliente não vê.

A ordem de estabilização é: **preservar → remover os 3 bloqueadores de segurança → unificar a fonte de dados → consertar a sincronização → só então adicionar backend.** As três primeiras fases não exigem backend e eliminam a maior parte do risco. A Fase 4 (camada de acesso a dados) é o que torna a Fase 5 possível sem reescrever o frontend.

Antes de investir nas Fases 4 e 5, é preciso responder **D-01** (instalação local ou hospedagem?) e **D-02** (a sincronização em tempo real é requisito real?), porque elas definem o escopo inteiro do restante do trabalho.
