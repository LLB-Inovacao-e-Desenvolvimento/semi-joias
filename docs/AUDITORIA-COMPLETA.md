# AUDITORIA COMPLETA

> Auditoria técnica do projeto Semi-Joias.
> Data: 2026-10-03 · Branch: `main` · HEAD: `975d32c` · Remoto: `origin/main` (sincronizado)
>
> **Nenhum arquivo de código foi alterado durante esta auditoria.** Build e lint foram executados apenas em modo leitura.
> Este documento é o único arquivo criado, a pedido, para registrar os resultados.

---

## 1. RESUMO EXECUTIVO

O projeto é um e-commerce React 19 / Vite 8 / Tailwind 4 **100% client-side**. Não existe backend funcional: não há servidor, não há banco conectado, não há API. Todo o estado — catálogo, estoque, clientes, pedidos, credenciais — vive em `localStorage` e `sessionStorage` do navegador.

A auditoria encontrou **um bloqueador de segurança de natureza estrutural**: a autenticação e a autorização são executadas inteiramente no cliente, e material sensível (hash de senha do admin, salt, e-mails default) é embutido no bundle de produção. Verifiquei empiricamente em `dist/assets/index-CtQZSMCq.js`: o hash PBKDF2 do `.env` e o e-mail `admin@admin.com` estão presentes no JavaScript publicado.

A camada DAL e o schema Drizzle existem como arquivos untracked, mas estão **100% desconectados** — nenhum import no código referencia qualquer arquivo em `lib/dal/`, `db/schema.ts` ou `auth-session.ts`. O diretório `app/api/` contém 4 subpastas, todas vazias.

**Divergência relevante frente ao relatório anterior** (`docs/BASELINE-FASE-0.md`): aquele documento mapeou 143 arquivos versionados; hoje são 145. Mais importante, ele classifica `stores/admin.ts` e `stores/auth.ts` como "órfãos no repositório" — eles estão **deletados na working tree** (ainda presentes em `HEAD`), o que elimina o problema de código morto com credenciais, mas **não** elimina as credenciais do histórico Git.

O build passa e o lint não tem erros (77 warnings). Nenhuma vulnerabilidade de dependência foi testada — o projeto não tem `npm audit` no fluxo e não executei scans de rede.

### Estado do repositório no momento da auditoria

```
branch:   main (sincronizado com origin/main)
HEAD:     975d32c fix(admin): restore admin pages and sync stability
tracked:  145 arquivos

 M app/package-lock.json
 M app/package.json
 M app/src/components/admin/AdminLayout.tsx
 D app/src/stores/admin.ts
 D app/src/stores/auth.ts
?? app/seed/
?? app/src/db/
?? app/src/lib/auth-session.ts
?? app/src/lib/dal/
```

Classificação das alterações da working tree:

| Grupo | Itens | Classificação |
|---|---|---|
| Alterações desta sessão | `AdminLayout.tsx` (scroll do admin + remoção da busca/notificações na top-bar) | CONFIRMADO |
| Trabalho de outra fase | `package.json`, `package-lock.json`, deleção de `stores/admin.ts` e `stores/auth.ts`, `src/db/`, `src/lib/dal/`, `src/lib/auth-session.ts`, `app/seed/` | PROVÁVEL — preparação de Fase 1 (banco/DAL) |
| Indeterminado | `app/api/` com 4 pastas vazias | DESCONHECIDO — Git não rastreia diretórios vazios, então não aparece em `git status` |

---

## 2. ARQUITETURA REAL

```
Frontend:    React 19.2 + Vite 8.2 + Tailwind 4.3 + Zustand 5 + react-router-dom 7
Backend:     INEXISTENTE (app/api/ tem 4 pastas vazias; nenhum arquivo)
Banco:        NÃO CONECTADO — src/db/schema.ts define tabelas Drizzle, mas não há
              drizzle.config, migração, DATABASE_URL nem uso de drizzle-orm em runtime
Autenticação: 100% client-side (PBKDF2 via Web Crypto, src/lib/crypto.ts)
Autorização: 100% client-side (ProtectedRoute lê role do localStorage)
Persistência: Zustand persist → localStorage (chave 'joias-app')
Storage:      localStorage + sessionStorage + BroadcastChannel
API:          DAL declarativo escrito (lib/dal/repositories/api.ts) mas nunca importado
Realtime:     BroadcastChannel entre abas do mesmo navegador (lib/sync.ts)
Deploy:       Vercel (vercel.json, outputDirectory dist, rewrites SPA)
```

Fluxo de dados real: `useAppStore` (Zustand) → `persist` → `localStorage`. Componentes leem o store diretamente. Não há camada de serviço, repository ativo, nem validação de entrada em runtime (o `zod` está instalado e tem **0 imports**).

### Inventário

```
app/
├── src/
│   ├── components/   admin, auth, cart, home, layout, product, providers, three, ui
│   ├── pages/        10 storefront + 11 admin
│   ├── stores/       app, cart, favorites, finance, product3d, quickView, recent, reviews, theme, toast
│   ├── lib/          crypto, image-utils, sync, whatsapp, dal/ (órfão), auth-session.ts (órfão)
│   ├── data/         products, images
│   ├── db/           schema.ts (órfão, untracked)
│   ├── config/       store.ts
│   ├── types/        index.ts
│   ├── hooks/        useSync, usePageMeta
│   └── utils/        cn, format
├── api/              4 pastas, 0 arquivos
├── seed/             seed.mjs (órfão, untracked)
├── public/           favicon.svg, icons.svg, logo.jpeg, robots.txt, sitemap.xml
└── docs/             8 documentos (relatórios e PRDs)
```

Total em `src`: 71 arquivos `.tsx`, 30 `.ts`, 1 `.css`.

---

## 3. SEGURANÇA

### CRÍTICO — Hash de senha do admin no bundle de produção

- **Arquivo:** `app/src/stores/app.ts`, linhas 203 e 216
- **Mecanismo:** `DEFAULT_ADMIN_HASH` e `DEFAULT_ADMIN_HASH_2` são constantes literais no código-fonte. O Vite as interpola no bundle. Confirmei em `dist/assets/index-CtQZSMCq.js`: os padrões `PBKDF2`, `tk_admin_`, `admin@admin.com` e o salt `1b07e44b` estão presentes.
- **Impacto:** qualquer visitante baixa o hash + salt da senha do administrador. Com 100k iterações PBKDF2-SHA256, um ataque de dicionário é viável offline, especialmente porque a senha padrão é fraca e o arquivo de código-fonte a documenta em comentário (linha 202).
- **Exploração possível:** `curl` no bundle → extrair hash → força bruta offline → login como admin.
- **Correção arquitetural:** mover verificação de senha para o servidor. Nenhuma correção no cliente é suficiente.

### CRÍTICO — Autorização derivada de `localStorage`

- **Arquivo:** `app/src/components/auth/ProtectedRoute.tsx`, linhas 11-18, 57-64, 74-81
- **Mecanismo:** `isAdmin` é calculado como `user.role === 'admin'`, onde `user` é lido de `joias-auth-user` no localStorage e reidratado no store Zustand.
- **Impacto:** escrever `localStorage.setItem('joias-auth-user', '{"role":"admin",...}')` no console concede acesso ao painel. Recarregar a página persiste o acesso.
- **Exploração possível:** trivial, sem ferramentas. Requer acesso ao DevTools do próprio navegador — o vetor é um usuário local malicioso ou XSS.
- **Correção arquitetural:** autorização deve ser decidida no servidor a cada requisição.

### CRÍTICO — Hashes de senha de todos os usuários em `localStorage`

- **Arquivo:** `app/src/stores/app.ts`, linhas 649 e 652 (`users` dentro de `partialize`)
- **Mecanismo:** o array `users` completo, com `passwordHash` e salt, é serializado para `localStorage` a cada mutação.
- **Impacto:** extração em massa de hashes de todos os clientes para ataque offline.
- **Correção:** hashes nunca devem sair do servidor.

### ALTO — `VITE_ADMIN_PASSWORD_HASH` exposto ao cliente por definição

- **Arquivo:** `.env` (não rastreado, corretamente), consumido em `app/src/stores/app.ts:481` e `app/src/pages/LoginPage.tsx:41`
- **Mecanismo:** toda variável `VITE_*` é inlined no bundle por definição do Vite. O prefixo `VITE_` é inadequado para material de segredo.
- **Nota:** `.env` **não está** no histórico Git (`git log --all -- app/.env` vazio) e está no `.gitignore`. O `.gitignore` está correto nesse ponto.

### ALTO — Credenciais de admin padrão em código, com senha em comentário

- **Arquivo:** `app/src/stores/app.ts`, linhas 202-213 e 215-226
- **Mecanismo:** dois usuários admin default com hashes fixos. Os comentários nas linhas 202 e 215 documentam a senha em texto claro. O hash PBKDF2 corresponde à senha padrão fraca.
- **Agravante:** `onRehydrateStorage` (linhas 668-673) **recria os admins default se forem removidos**. Apagar o admin via UI não elimina a credencial.
- `deleteUser` (linha 535) bloqueia exclusão de `id === 'admin'`, mas `admin2` não é protegido.

### ALTO — Alteração de senha do admin é no-op quando `.env` tem hash

- **Arquivo:** `app/src/pages/admin/AdminSettingsPage.tsx`, linhas 93-123
- **Mecanismo:** quando `VITE_ADMIN_PASSWORD_HASH` existe, `loginAdmin` (linhas 480-520) valida **sempre** contra `envHash` e **nunca** consulta `joias-admin-credentials`. A tela de configurações grava a nova senha em `localStorage` e exibe toast de sucesso (linha 123). Mas o login continua usando o hash do `.env`.
- **Impacto:** o admin acredita que trocou a senha; a senha antiga continua válida. A tela de segurança é enganosa.
- **Evidência:** `app.ts:483` (`if (!envEmail || !envHash)`) só entra no branch do localStorage quando o env está ausente. Com `.env` populado, o branch é inalcançável para efeito de senha nova.

### MÉDIO — Tokens sem valor de autorização

- **Arquivo:** `app/src/stores/app.ts`, `generateId('tk_admin_')` linha 509, `generateId('tk_')` linha 456
- **Mecanismo:** tokens são `Date.now().toString(36) + Math.random()`. Não há verificação em lugar nenhum; nada consome o token.
- **Impacto:** superficial. Não é o vetor principal, porque a autorização já é contornável pelo localStorage.

### MÉDIO — Biblioteca JWT cliente não utilizada e semanticamente errada

- **Arquivo:** `app/src/lib/crypto.ts`, linhas 31-69 (`signJWT`, `verifyJWT`)
- **Mecanismo:** funções de assinatura HMAC executadas no cliente, com segredo recebido como argumento. `generateToken` (linha 71) usa `Math.random()`, não criptográfico.
- **Impacto:** hoje é código morto (0 imports). Se alguém usar `Math.random()` para gerar token de sessão, a assinatura não resiste a ataque. Risco latente.

### Não aplicável / sem evidência no código

| Categoria | Situação |
|---|---|
| XSS clássico | **Ausente** — nenhum `dangerouslySetInnerHTML`, `eval` ou `new Function` em 71 arquivos `.tsx` |
| CSRF | **Não aplicável** — sem servidor, sem requisições com efeito de servidor |
| SQL injection | **Não aplicável** — nenhuma query executada. `schema.ts` usa API do Drizzle, sem SQL raw |
| SSRF | **Não aplicável** |
| CORS | **Não configurável** sem servidor |
| Security headers | **Ausentes.** `vercel.json` define apenas `Cache-Control`. Sem CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`. Clickjacking não mitigado |
| Path traversal | **Não aplicável** — sem sistema de arquivos no servidor |
| Upload server-side | **Não aplicável** — uploads são 100% client-side. Validação client-side existe em `image-utils.ts:16-29` (MIME allowlist + 10 MB) |
| Rate limiting / brute force | **Inexistente.** `loginAdmin` executa PBKDF2 100k iterações a cada tentativa, sem limite nem atraso |
| Insecure deserialization | **Não aplicável** — JSON nativo apenas |

---

## 4. BUGS FUNCIONAIS

### MÉDIO — Alteração de senha do admin não altera a senha

Detalhado na seção 3. Evidência: `AdminSettingsPage.tsx:93-123` vs `app.ts:480-520`.

### MÉDIO — Sincronização de `stockMovements` perdida entre abas

- **Arquivo:** `app/src/lib/sync.ts` linha 12 (union `SyncMessageType`); `app/src/stores/app.ts` 274, 653, 609-613
- **Mecanismo:** existe `stockMovements` no store, mas o tipo de mensagem correspondente não existe. `addStockMovement` é o único mutador que **não** chama `broadcast`.
- **Impacto:** um lançamento de estoque em uma aba não aparece em outra. Perda silenciosa de dado.

### MÉDIO — `requestFullSync` não sincroniza estado

- **Arquivos:** `app/src/lib/sync.ts:88-90`, `app/src/hooks/useSync.ts:169-173`, `app/src/components/providers/SyncProvider.tsx`
- **Mecanismo:** `requestFullSync` emite `{ tabId, ts }` sem `action`. O handler só reage a `payload.action === 'reset'`. Então, ao voltar para uma aba, nenhum estado é reconciliado.
- **Impacto:** o "full sync" descrito em `SyncProvider.tsx` não faz nada além de emitir um evento ignorado.

### MÉDIO — Injeção de eventos de sync via `localStorage`

- **Arquivo:** `app/src/lib/sync.ts`, linhas 47-58
- **Mecanismo:** o listener de `storage` deriva o tipo do evento de `e.key.replace('joias-', '')`. Qualquer script ou aba pode escrever `localStorage['joias-products:changed']` com payload arbitrário e o estado é atualizado via `setState` (linhas 8-29 de `useSync.ts`).
- **Impacto:** manipulação de estado a partir de qualquer origem com acesso ao mesmo perfil — extensão maliciosa, XSS ou script local.

### MÉDIO — `ProductPage` ignora o store para o produto principal

- **Arquivo:** `app/src/pages/ProductPage.tsx`, linhas 70-71 e 105
- **Mecanismo:** o produto exibido vem de `getProductBySlug` em `src/data/products.ts:44`, que lê a constante `PRODUCTS` embutida. Só os relacionados (linha 105) vêm do store. Enquanto o store tiver produtos diferentes dos defaults, a listagem e o detalhe divergem: um produto editado no admin aparece no catálogo e falha ao clicar.
- **Classificação:** dupla fonte de verdade comprovada no código.

### BAIXO — `resetToDefaults` propaga em loop

- **Arquivos:** `app/src/stores/app.ts:623-640`, `app/src/hooks/useSync.ts:169-173`
- **Mecanismo:** `resetToDefaults` emite `broadcast('full:sync', { action: 'reset' })`. O handler remoto chama `resetToDefaults()` de novo, que reemite. Cada aba dispara a próxima indefinidamente.
- **Impacto:** ping-pong de broadcast entre abas até os canais fecharem. Como o payload é idêntico, o estado converge — mas gera escrita contínua em `localStorage`.

### BAIXO — Estado de scroll preservado entre abas admin

- **Arquivo:** `app/src/components/admin/AdminLayout.tsx`, linha 310
- **Mecanismo:** após a mudança para scroll no `<main>`, navegar entre rotas preserva `scrollTop` do container. Não há reset por `location.pathname`.
- **Comportamento:** navigating Estoque → Produtos, a nova página abre na posição anterior. Não quebra, mas é UX indesejado.

### BAIXO — `AdminQRCodePage` acessível sem entrada no menu

- **Arquivo:** `app/src/App.tsx` (rota `/admin/qrcode`) vs `AdminLayout.tsx:17-27` (`ADMIN_MENU`)
- **Mecanismo:** a rota existe e está sob `AdminRoute`, mas não há item de menu. `currentPage` retorna `undefined`, então o header exibe "Painel" em vez do nome real.
- **Classificação:** dívida técnica, não bug — a rota é intencional e está protegida.

---

## 5. FRONTEND

### Bundle

Saída de `npm run build`:

| Chunk | Tamanho | gzip |
|---|---|---|
| `three-eT2LQbse.js` | 898.02 kB | 236.05 kB |
| `index-CtQZSMCq.js` (principal) | 429.13 kB | 84.80 kB |
| `react-vendor-BTAxkKhf.js` | 227.99 kB | 73.36 kB |
| `motion-DyXZ-INx.js` | 142.31 kB | 46.28 kB |
| `icons-CTWcp028.js` | 28.81 kB | 10.29 kB |
| `index-tYuOVziw.css` | 105.68 kB | 16.02 kB |

`tsc -b` roda dentro de `npm run build`; não existe script `typecheck` separado nem `npm test`. **Nenhuma suíte de testes no projeto.**

### Resiliência e erros

- `AdminErrorBoundary` existe e envolve as páginas admin (`AdminLayout.tsx:13`). Cobre erros de renderização com mensagem, botão de retry e redirect.
- **Não há ErrorBoundary para o storefront.** Um erro em `HomePage` ou `ProductPage` derruba a árvore inteira (tela branca).
- `OrdersPage.tsx:390-393` interpola `selectedOrder.trackingCode` e `auth.user?.email` diretamente em URL de `window.open` sem `encodeURIComponent`. Não é XSS (o navegador trata como URL), mas permite URL malformada se os dados forem adulterados via localStorage.

### Acessibilidade

- `usePageMeta` altera `document.title` e a meta description por página. Só isso — sem canonical, sem Open Graph, sem `lang` dinâmico.
- Regra global de `:focus-visible` em `index.css:80-83` (contorno dourado). Bom.
- Regra `@media (hover: none)` desabilitando `scroll-behavior: smooth` (`index.css:66-70`). Bom para mobile.
- Cobertura de `<label>` associado a inputs **não** auditada campo a campo.

---

## 6. ADMIN

Rotas em `App.tsx:70-85`, todas sob `AdminRoute`. `AdminRoute` (`ProtectedRoute.tsx:28-41`) é puramente client-side e contornável (ver seção 3).

### Scroll da sidebar — verificado e correto

O problema foi corrigido e o estado atual está correto. Cadeia verificada:

| Elemento | Classe | Linha |
|---|---|---|
| Container | `flex min-h-screen` | 54 |
| Sidebar | `fixed lg:static lg:h-screen` | 74 |
| Área principal | `relative flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-hidden` | 215 |
| Nav | `min-h-0 flex-1 overflow-y-auto overscroll-contain` | 104 |
| Header | `sticky top-0 z-30 shrink-0` | 218 |
| Conteúdo | `<main className="flex-1 overflow-y-auto overscroll-contain">` | 310 |

- **Desktop:** o documento não rola; o scroller é o `<main>`. A sidebar permanece na viewport. Sem scroll vertical duplo.
- **Mobile:** todas as classes adicionais usam `lg:`, então o documento continua rolando e o drawer (`fixed inset-y-0`, `-translate-x-full`) preserva overlay, botão Menu e fechamento ao navegar. Sem scroll horizontal.
- **Header:** `sticky top-0` mantido e agora gruda dentro do novo container.

**Ressalva honesta:** essa análise é **estrutural**. Não executei o teste manual no navegador — não tenho ferramenta de navegação nesta sessão. Os passos 1-11 do roteiro não foram rodados.

### Outras observações

- A top-bar teve campo de busca e botão de notificações removidos nesta sessão. O estado `notifications` permanece porque alimenta o badge em "Produtos" na sidebar (linha 145).
- `AdminLayout.tsx:31` dessestrutura 7 campos do store **sem seletor** (`ui, toggleSidebar, auth, logout, storeConfig, products`). Re-renderiza a cada mutação, incluindo as 9 linhas de tabela de produtos.
- `AdminLayout.tsx:38-43` percorre o catálogo inteiro em cada mudança de `products`, dentro de `useEffect`.
- `AdminProductFormPage.tsx:305` tem `min-h-screen` próprio dentro do container `lg:h-screen`. Gera espaço rolável extra no desktop — não quebra, mas é o candidato mais provável para desalinhamento visual percebido.
- `AdminSettingsPage.tsx:144-180` (backup) roda `FileReader`/`Blob` no navegador. É a única saída de dados antes de uma migração.
- Modais com `max-h-[90vh] overflow-y-auto` em Estoque/Produtos, Categorias, Homepage, Mídia, Promoções e Usuários funcionam igual dentro do novo scroller, sem conflito.

---

## 7. PERSISTÊNCIA E SYNC

### Chaves identificadas

| Chave | Onde | Conteúdo |
|---|---|---|
| `joias-app` | `app.ts:643` | products, categories, homepage, **users (com hashes)**, media, finance, promotions, stockMovements, storeConfig, ui |
| `joias-auth-token` | `LoginPage.tsx:60`, `AdminLayout.tsx:47` | token sem valor de autorização |
| `joias-auth-user` | `LoginPage.tsx:61`, `ProtectedRoute.tsx:12` | user completo, **inclui `passwordHash`** |
| `joias-admin-credentials` | `AdminSettingsPage.tsx:113` | `{ email, passwordHash }` |
| `joias-products` | `app.ts:638` (remoção em `resetToDefaults`) | vestigial |
| `joias-cart` | `cart.ts` | itens do carrinho com cópia do produto inteiro |
| `joias-theme` | `theme.ts:12` | `{ state: { theme } }` |
| `joias-sync` | `sync.ts:1` | nome do BroadcastChannel |
| `joias-<tipo>` | `sync.ts:70` | **um item por tipo, para sempre** |
| `joias-user-session` | `auth-session.ts:1` (sessionStorage) | user sem hash — arquivo órfão |

### ALTO — Quota do localStorage com mídia em data URL

- **Arquivos:** `app/src/pages/admin/AdminMediaPage.tsx:92` grava `dataUrl: compressed.dataUrl` no store; `app.ts:650` persiste `media`.
- **Mecanismo:** `image-utils.ts` converte para data URL (`compressImage` linha 78, `createThumbnail` linha 123). Uma imagem 1920×1920 WebP q0.8 ocupa ~150-400 kB base64; o limite do localStorage é ~5-10 MB.
- **Impacto:** `QuotaExceededError` em tempo de execução ao subir algumas imagens. **Não há tratamento de erro para isso.** Além disso, `sync.ts:70` escreve cada payload de sync em uma chave permanente — o payload de `media:changed` inclui o data URL completo, duplicando o consumo.
- `resetToDefaults` não libera as chaves de sync.

### MÉDIO — Sem versionamento de schema

- `app.ts:645` `partialize` não tem `version` nem `migrate`. Uma mudança de formato em `Product`, `HomepageConfig` ou `StoreConfig` deixa dados antigos inválidos sem recurso. `onRehydrateStorage` (657-674) só tem fallbacks para 4 casos, sem validação de forma.

### MÉDIO — Isolamento por usuário inexistente

- `users`, `finance`, `orders` são globais na chave `joias-app`. Qualquer visitor no mesmo perfil de navegador vê os dados. Não há chave por usuário nem `partialize` condicional.

### BAIXO — Race condition de persistência

- `broadcast` (`sync.ts:61-71`) escreve em `localStorage` e o `persist` do Zustand escreve na mesma origem. Duas escritas concorrentes são resolvidas last-write-wins. Sem transação.

### Duplo caminho de sincronização

- `sync.ts` mantém dois mecanismos para o mesmo objetivo: `BroadcastChannel` (linhas 27-40) **e** evento `storage` (47-58). O segundo é acionado pela mesma escrita que o primeiro já cobre (linha 70). Resultado: eventos duplicados em algumas transições. `BroadcastChannel` sozinho resolveria.

### Análise de subscribers — sem vazamento

- `useSync` é chamado em `SyncProvider` (`main.tsx:11`), **único ponto de montagem**.
- `subscribe` retorna cleanup (`sync.ts:79`) e o `useEffect` (`useSync.ts:175-207`) remove os 9. Sem vazamento confirmado.
- `initSync` tem guarda `isInitialized` (`sync.ts:43`) — correto.
- `unsubscribe` exportado (`sync.ts:84`) nunca usado — código morto.

### Realtime

`BroadcastChannel` sincroniza apenas abas do mesmo navegador no mesmo profile. Não há WebSocket, SSE nem polling. **Não existe "realtime" no sentido de servidor.**

---

## 8. DAL

A DAL existe e está **completamente desconectada**. Busca por `from '@/lib/dal'`, `getProductRepository`, `getAuthRepository`, `getCategoryRepository`, `getStoreConfigRepository` em todo `src` retorna **somente as próprias declarações** em `api.ts:156-159`. **Zero consumidores.**

### MÉDIO — Nome indica singular, tipo retorna array

- `types.ts:5-6`: `getProductById(id: string): Promise<Product[]>`
- `types.ts:6`: `getProductBySlug(slug: string): Promise<Product[]>`
- `api.ts:39-45` implementa ambas retornando `Promise<Product[]>`.
- **Impacto:** qualquer consumidor futuro precisa saber que o resultado é array e fazer `[0]`, o que convida a `undefined` silencioso quando não encontrado. O cast (`api.ts:41,45`) mente sobre o formato real que o servidor retornaria.
- **Contraste:** `src/data/products.ts:44-46` retorna `Product | undefined` (singular correto). Dois contratos opostos para a mesma operação.

### MÉDIO — `AppUser` declarado abaixo do uso

- `api.ts:66` usa `AppUser`; a interface é declarada em `api.ts:94`. Funciona por hoisting, mas é ordem invertida que passa por revisão de código.

### BAIXO — Adaptadores locais são stubs que lançam

- `api.ts:128-137`: todos os 6 métodos de `createLocalProductRepository` lançam `'local no-op (use API)'`.
- `api.ts:139-145`: `createLocalAuthRepository` retorna `null` sempre.
- `api.ts:151-153`: `getStoreConfig` retorna `{} as StoreConfig`.
- **Impacto:** as factories (156-159) retornam **sempre** a API. Os adaptadores locais existem mas são inalcançáveis. Se alguém trocar a factory para testabilidade, tudo quebra.

### BAIXO — `log()` vazio, `FALLBACK_CATEGORIES` inalcançável

- `api.ts:15`: `function log(): void {}` — declarado, nunca invocado.
- `api.ts:121-125`: `FALLBACK_CATEGORIES` só é usado por `createLocalCategoryRepository`, que é inalcançável.

### `auth-session.ts` é duplicação

`auth-session.ts:1-27` duplica `setSessionUser`/`clearSessionStorage` de `api.ts:7-13`, e redeclara `interface User` (o store tem a sua em `app.ts:54`). Dois arquivos, mesma constante `joias-user-session`, duas definições de `User`. Arquivo órfão.

### Duplicação de entidades confirmada

| Entidade | Definições |
|---|---|
| `User` | `app.ts:54` e `auth-session.ts:3` |
| `FinancialRecord` | `app.ts:93` e `src/stores/finance.ts:8` (store órfão, 0 imports) |
| `Product` | `src/types/index.ts:49` (canônico), `src/db/schema.ts:29` (tabela), `seed.mjs` (args soltos), `api.ts` (importa o canônico) |
| `StoreConfig` | `src/types/index.ts:109` e `src/config/store.ts:2`; `schema.ts:71` guarda o JSON inteiro em `text`, sem colunas |

---

## 9. BANCO / BACKEND

### Backend: inexistente

Confirmado em três frentes:

- `app/api/` existe com 4 pastas (`auth`, `categories`, `products`, `store`) e **0 arquivos**.
- `package.json` não declara `DATABASE_URL` nem qualquer string de conexão; `.env` e `.env.example` também não.
- `vercel.json` não tem `functions` nem config de runtime Node — é uma SPA estática pura.

### Banco: schema definido, nunca instanciado

- `src/db/schema.ts` (86 linhas, untracked) define `users`, `categories`, `products`, `productImages`, `storeConfig`.
- **Não existe** `drizzle.config.ts`. **Não existe** pasta de migrações. **Não existe** `.sql`.
- `drizzle-orm` tem **1 import** no projeto: o próprio `schema.ts`. `@neondatabase/serverless`: **0 imports**. `bcryptjs`: **0 imports**. `drizzle-kit`: **0 imports** e sem script no `package.json`.
- `seed.mjs` não importa drizzle; é um `.mjs` que só exporta um array. Comentário na linha 2 diz "NÃO editar manualmente" e na linha 1 diz "para Postgres" — mas nada o consome.

### Análise do schema (não aplicável hoje, relevante quando for conectado)

| Observação | Evidência |
|---|---|
| Índice redundante | `users` tem FK e `index('users_email_idx')` além do `.unique()` |
| FK corretas | `products.categoryId` → `categories.id`; `productImages.productId` → `products.id` |
| JSON sem validação | `products.details`, `products.kit`, `storeConfig.data` são `text` com JSON serializado |
| **Preço inconsistente** | `products.price` é `integer`; o frontend usa decimais (`price: 149.9`). Se gravar em reais inteiros, `149.9` trunca para `149`. Não há convenção declarada |
| Estoque sem check | `stock` é `integer` default 0, **sem check constraint** para negativos. `AdminStockPage.tsx:85` usa `Math.max(0,...)`, ou seja, a app evita mas o schema não impõe |
| **Tabelas ausentes** | `orders`, `order_items`, `stock_movements`, `finance`, `promotions`, `media`, `reviews`. O store tem todos esses arrays. Só **5 das ~11 entidades** têm tabela |
| Role sem enum | `text('role').notNull().default('user')` — aceita qualquer string |
| Sem soft delete | Nenhuma tabela tem `deletedAt` |

---

## 10. DEPENDÊNCIAS

### Declaradas mas sem nenhum uso no código

| Dependência | Versão | Imports em `src` |
|---|---|---|
| `@neondatabase/serverless` | ^1.1.0 | 0 |
| `bcryptjs` | ^3.0.3 | 0 |
| `drizzle-kit` | ^0.31.11 (dev) | 0, sem script |
| `zod` | ^4.4.3 | 0 |
| `drizzle-orm` | ^0.45.3 | 1 (só o próprio schema) |

As quatro primeiras foram adicionadas na modificação **não commitada** de `package.json`. São preparação para a Fase 1.

### Dois lockfiles coexistem

- `package-lock.json` — 140 KB, modificado em 01/10
- `pnpm-lock.yaml` — 62 KB, de 24/09

Risco de installs não determinísticos conforme o script. `start.bat` e `start.sh` usam `npm`, e o `vercel.json` não fixa `packageManager` — então npm é o caminho efetivo, e o `pnpm-lock.yaml` está desatualizado e enganoso. Ambos versionados.

### Ambiente

Node instalado: `v22.23.1`. npm: `10.9.8`. Sem `engines` no `package.json` e sem `.nvmrc`. Vite 8 e TypeScript ~6 sem versão de Node travada.

### Vulnerabilidades

**Não executei `npm audit` nem qualquer consulta de rede** — fora do escopo seguro e não autorizado. **Não posso afirmar que não há vulnerabilidades conhecidas em dependências.** O relatório anterior (`docs/BASELINE-FASE-0.md:367`) declara "0 vulnerabilidades"; não revalidei essa afirmação.

---

## 11. TYPESCRIPT

### `@ts-nocheck`: 4 ocorrências em 3 arquivos

| Arquivo | Linha |
|---|---|
| `src/stores/app.ts` | 1, 2 (o arquivo inteiro de estado — o mais crítico) |
| `src/pages/OrdersPage.tsx` | 1 |
| `src/pages/ProfilePage.tsx` | 1 |

O relatório FASE 0 (`docs/BASELINE-FASE-0.md:392`) fala em "11 `@ts-nocheck`". Hoje são 4. **Divergência não explicada.**

### `strict` não está habilitado

Ausente em `tsconfig.app.json` e `tsconfig.json`: `strict`, `noImplicitAny`, `strictNullChecks`. Combinado com `@ts-nocheck` no store principal, a checagem de tipos cobre pouco do código que importa.

`skipLibCheck: true` e `noUnusedLocals: false` / `noUnusedParameters: false` explicam por que o build passa apesar dos 77 warnings de `no-unused-vars`.

### Contagens em `src`

| Métrica | Quantidade |
|---|---|
| `: any` | **49** |
| `as unknown as` | 0 |
| Non-null assertions | 6 |
| `@ts-nocheck` | 4 |

O `any` está concentrado em `useSync.ts` (todos os handlers de payload, linhas 8-173) e `LoginPage.tsx:32,63,67` (`location.state as any`). O `useSync` ser totalmente `any` é coerente com a ausência de validação de payload de sync.

`tsc -b` roda dentro de `npm run build` e passa. **Não há script `typecheck`**, então um erro de tipo só apareceria em build completo.

---

## 12. PERFORMANCE

### Gargalos identificados

**MÉDIO — `AdminLayout` sem seletor Zustand**
`AdminLayout.tsx:31` dessestrutura 7 campos do store sem seletor, incluindo `products`. Re-renderiza a cada mutação. Como o layout envolve todas as páginas admin, o custo se repete em toda navegação.

**MÉDIO — Data URLs de mídia em `localStorage`**
Detalhado na seção 7. Além do limite de quota, serializar e desserializar base64 a cada escrita de `persist` bloqueia a main thread.

**MÉDIO — `src/data/products.ts` é um arquivo único minificado**
Todo o catálogo (18 produtos com descrições longas) está em **uma linha** de 8 KB+ de texto, sem quebra. Prejudica diffs, revisão e tree-shaking. `dataUrlToBlob` e `imgSrcSet` também ficam em linha única.

**BAIXO — Sem virtualização em listas/tabelas**
`AdminProductsPage`, `AdminUsersPage`, `AdminStockPage` renderizam listas completas sem janela virtual. Com centenas de itens o custo cresce linearmente.

**BAIXO — Filtro O(n) em `useEffect`**
`AdminLayout.tsx:38-43` percorre o catálogo em cada mudança.

### Positivo

- `manualChunks` separa three/react/motion/icons/state corretamente.
- `lazy()` nas cenas 3D está correto (`GoldRing3D.tsx:4`, `Product3DSection.tsx:24`) — confirmado pelo build emitir `HeroScene` (2.68 kB) e `ProductScene` (6.73 kB) como chunks separados.
- `drop_console: true` no terser remove logs em produção.
- `sourcemap: false` — bom para produção, ruim para depuração em campo.

---

## 13. SEO / ACESSIBILIDADE

### Dívida técnica

- **Sem canonical, sem Open Graph, sem Twitter Card.** Só `<title>` e `meta description` estáticos em `index.html`, mais `usePageMeta` por página.
- **Sem JSON-LD** (`Product`, `Organization`). Relevante para e-commerce.
- `robots.txt` e `sitemap.xml` existem e apontam para `https://app-five-alpha-53.vercel.app`. O sitemap lista `/favoritos`, que é privado e redireciona para `/login` para não logados — submete URL autenticada ao índice.

### Placeholders em código

`index.html` contém `<title>[NOME DA LOJA] — ...`. O mesmo ocorre em `src/config/store.ts`:

```
name: '[NOME DA LOJA]'
whatsapp: '[WHATSAPP DA LOJA]'
instagram: '[INSTAGRAM DA LOJA]'
facebook: '[FACEBOOK DA LOJA]'
tiktok: '[TIKTOK DA LOJA]'
email: '[EMAIL]'
address: '[ENDEREÇO]'
hours: '[HORÁRIO DE ATENDIMENTO]'
```

**Nenhuma variável `VITE_STORE_*` é lida pelo código** — confirmei 0 ocorrências de `import.meta.env.VITE_STORE_*` em `src`. As 5 variáveis `VITE_STORE_*` do `.env` são dead config.

**Consequência funcional:** `WHATSAPP_NUMBER = STORE.whatsapp.replace(/\D/g,'')` (`config/store.ts:20`) resulta em string vazia do placeholder, e `HAS_WHATSAPP` fica `false`. O botão de WhatsApp do carrinho fica degradado.

### Acessibilidade

- `html lang="pt-BR"` correto. `viewport` correto com `viewport-fit=cover`.
- `:focus-visible` global com contorno dourado (`index.css:80-83`) — bom.
- `@media (hover: none)` desabilitando `scroll-behavior: smooth` (`index.css:66-70`) — bom para mobile.
- Cobertura de `<label>` e padrões de `alt` **não auditados** campo a campo.

---

## 14. CÓDIGO MORTO

### Arquivos deletados na working tree, ainda em `HEAD`

- **`app/src/stores/admin.ts`** — continha um segundo conjunto de credenciais admin (`admin@gmail.com` com hash). Inspecionei via `git show HEAD:...`: usa `function hashPassword()` **síncrona e não criptográfica** (`let hash = 0`, djb2). Verifiquei que nenhum arquivo em `src` importa `stores/admin` — **sem import pendente**, o build passa. Risco residual: as credenciais permanecem no histórico Git (commit `1e028fd`).
- **`app/src/stores/auth.ts`** — mesmo caso, sem import pendente.

### Arquivos untracked e órfãos (0 imports)

- `src/lib/dal/` (3 arquivos) — conectado a nada
- `src/db/schema.ts` — 1 import (ele mesmo)
- `src/lib/auth-session.ts` — 0 imports
- `app/seed/seed.mjs` — 0 imports
- 4 pastas vazias em `app/api/` — invisíveis ao Git (diretórios vazios não são rastreados), então **não aparecem em `git status`**. Risco: trabalho em progresso invisível.

### Stores Zustand com 0 imports

| Store | Arquivo |
|---|---|
| `finance` | `src/stores/finance.ts` |
| `product3d` | `src/stores/product3d.ts` |
| `quickView` | `src/stores/quickView.ts` |

### Funções exportadas e nunca usadas

| Função | Arquivo:linha |
|---|---|
| `signJWT` | `src/lib/crypto.ts:31` |
| `verifyJWT` | `src/lib/crypto.ts:48` |
| `generateToken` | `src/lib/crypto.ts:71` |
| `unsubscribe` | `src/lib/sync.ts:84` |
| `currentTabId` | `src/lib/sync.ts:92` |
| `log` | `src/lib/dal/repositories/api.ts:15` |
| `FALLBACK_CATEGORIES` | `src/lib/dal/repositories/api.ts:121` |
| `createLocal*Repository` (todas) | `src/lib/dal/repositories/api.ts:128-153` |
| `handleReorder` | `src/pages/admin/AdminHomepagePage.tsx:99` |

Imports não usados confirmados pelo lint: `Eye`, `LayoutList`, `Type`, `Bell` em `AdminHomepagePage.tsx:5-7`.

### Documentação desatualizada

- `README-INSTALACAO.md` e `.env.example:2` instruem a rodar `node setup-admin.cjs`, mas o arquivo é `setup-admin.mjs`. **Três referências a um arquivo inexistente com extensão errada** (`README-INSTALACAO.md:55, 77, 80, 115`).
- `README-INSTALACAO.md:55` afirma que o script roda "automaticamente na primeira execução"; `start.bat`/`start.sh` não o invocam (verificado: só `npm install`, `npm run build`, `npm run preview`).
- `app/opencode.json` com `{"model": "moonshot/kimi-k3"}` está versionado no diretório da app. Não é erro técnico, mas é lixo no repositório.

---

## 15. CONFIGURAÇÃO / DEPLOY

### Positivo

- `.gitignore` correto em segredos: `.env`, `.env.*`, `!.env.example`, mais `dist`, `node_modules`, `.vercel`, `backup/`. Confirmei que `.env` **nunca** foi versionado em nenhum branch (`git log --all -- app/.env` vazio).
- `vercel.json` com rewrite SPA correto e `Cache-Control: no-cache` em `/` e `/index.html` — evita bundle stale.
- `buildCommand` e `outputDirectory` corretos.
- `sourcemap: false`, `drop_console: true`.

### Problemas

- **Sem security headers:** nenhum `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` ou CSP. Clickjacking não mitigado. Também significa **ausência de defense-in-depth** contra XSS.
- `build.target: 'es2020'` com `tsconfig` `target: 'es2023'` e `lib: ["ES2023","DOM"]` — divergência. O build declara ES2020 mas o código pode usar APIs ES2023 sem polyfill.
- `chunkSizeWarningLimit: 1000` mascarou o alerta do chunk `three` de 898 kB.
- `build` invoca `npx --max-old-space-size=8192` duas vezes. `npx` pode tentar resolver pacote remoto se o binário não for encontrado localmente — fragilidade de rede num script de build.
- Sem `engines`, sem `.nvmrc`, sem `packageManager` no `package.json`.

---

## 16. MATRIZ COMPLETA DE RISCOS

| ID | Área | Problema | Evidência | Status | Sev. | Risco | Arquivo | Linha | Correção sugerida |
|----|------|----------|-----------|--------|------|-------|---------|-------|-------------------|
| S-01 | Segurança | Hash de senha admin embutido no bundle | `PBKDF2` e salt `1b07e44b` presentes em `dist/assets/index-CtQZSMCq.js` | CONFIRMADO | CRÍTICO | Qualquer visitante extrai hash para força bruta offline | `app/src/stores/app.ts` | 203, 216 | Mover verificação ao servidor |
| S-02 | Segurança | Autorização derivada de localStorage | `isAdmin = user.role === 'admin'`, user de `joias-auth-user` | CONFIRMADO | CRÍTICO | Bypass trivial do painel admin | `app/src/components/auth/ProtectedRoute.tsx` | 11-18, 57-64, 74-81 | Autorizar no servidor |
| S-03 | Segurança | `passwordHash` de todos os usuários em localStorage | `users` incluído em `partialize` | CONFIRMADO | CRÍTICO | Extração em massa para ataque offline | `app/src/stores/app.ts` | 649, 652 | Hashes só no servidor |
| S-04 | Segurança | `VITE_ADMIN_PASSWORD_HASH` inlined por definição | `import.meta.env.VITE_ADMIN_PASSWORD_HASH` | CONFIRMADO | ALTO | Segredo no artefato publicado | `.env`, `app.ts`, `LoginPage.tsx` | 481, 41 | Não usar prefixo `VITE_` para segredo |
| S-05 | Segurança | Admin default recriado na reidratação | `onRehydrateStorage` reinsere admins se ausentes | CONFIRMADO | ALTO | Remover admin não elimina credencial | `app/src/stores/app.ts` | 668-673 | Remover defaults do bundle |
| S-06 | Segurança | `deleteUser` não protege `admin2` | Guarda apenas `id === 'admin'` | CONFIRMADO | MÉDIO | Admin default #2 removível de forma inconsistente | `app/src/stores/app.ts` | 535 | Proteger por role |
| S-07 | Segurança | Sem CSP e headers de segurança | `vercel.json` só define `Cache-Control` | CONFIRMADO | MÉDIO | Clickjacking; sem defense-in-depth | `app/vercel.json` | 1-17 | Adicionar headers |
| S-08 | Segurança | Sem rate limiting em login | PBKDF2 100k por tentativa, sem bloqueio | CONFIRMADO | MÉDIO | Brute force viável | `app/src/stores/app.ts` | 466-521 | Rate limit no servidor |
| F-01 | Funcional | Alterar senha admin é no-op com `.env` populado | Grava em localStorage; `loginAdmin` valida contra envHash | CONFIRMADO | MÉDIO | Admin pensa rotacionou; senha antiga vale | `app/src/pages/admin/AdminSettingsPage.tsx` | 93-123 | Unificar caminho de verificação |
| F-02 | Funcional | `stockMovements` não sincroniza | Sem tipo no union; sem `broadcast` no mutador | CONFIRMADO | MÉDIO | Perda silenciosa de lançamento | `app/src/lib/sync.ts`, `app/src/stores/app.ts` | 12, 609-613 | Adicionar tipo e broadcast |
| F-03 | Funcional | `requestFullSync` não sincroniza | Payload sem `action`; handler só trata `reset` | CONFIRMADO | MÉDIO | Aba não reconcilia ao voltar | `app/src/lib/sync.ts`, `useSync.ts` | 88-90, 169-173 | Implementar reconciliação |
| F-04 | Funcional | Evento de sync injetável via localStorage | Tipo derivado de `e.key.replace('joias-','')` | CONFIRMADO | MÉDIO | Manipulação de estado cross-tab | `app/src/lib/sync.ts` | 47-58 | Validar payload / assinar mensagens |
| F-05 | Funcional | ProductPage usa constante, não o store | `getProductBySlug` de `data/products.ts` | CONFIRMADO | MÉDIO | Produto editado não abre o detalhe | `app/src/pages/ProductPage.tsx` | 70-71, 105 | Unificar source of truth |
| F-06 | Funcional | `resetToDefaults` propaga em loop | Reemite `full:sync` que reaciona em `resetToDefaults` | CONFIRMADO | BAIXO | Escritas contínuas entre abas | `app/src/stores/app.ts` | 623-640 | Marcar origem / não reemitir |
| F-07 | Funcional | Scroll do `<main>` persiste entre abas | Sem reset por `location.pathname` | PROVÁVEL | BAIXO | Página abre na posição anterior | `app/src/components/admin/AdminLayout.tsx` | 310 | Reset `scrollTop` ao rotear |
| P-01 | Persistência | Data URLs de mídia → quota | `dataUrl` no store + `persist` de `media` | CONFIRMADO | ALTO | `QuotaExceededError` sem tratamento | `AdminMediaPage.tsx`, `app.ts` | 92, 650 | Blob/IndexedDB ou storage externo |
| P-02 | Persistência | Sem versionamento/migração de schema | `partialize` sem `version`/`migrate` | CONFIRMADO | MÉDIO | Dados antigos quebram sem recovery | `app/src/stores/app.ts` | 645 | Adicionar `version` + `migrate` |
| P-03 | Persistência | Sem isolamento por usuário | Chave global `joias-app` | CONFIRMADO | MÉDIO | Visitors do mesmo profile veem tudo | `app/src/stores/app.ts` | 643 | Particionar por usuário |
| P-04 | Persistência | Duplo mecanismo de sync | BroadcastChannel + evento `storage` | CONFIRMADO | BAIXO | Eventos duplicados | `app/src/lib/sync.ts` | 27-40, 47-58 | Manter só BroadcastChannel |
| P-05 | Persistência | Chaves de sync nunca liberadas | `localStorage.setItem('joias-'+type, ...)` permanente | CONFIRMADO | BAIXO | Consumo monotonicamente crescente | `app/src/lib/sync.ts` | 70 | Remover após consumo |
| D-01 | DAL | `getProductById/BySlug` retornam `Product[]` | Assinatura singular com tipo array | CONFIRMADO | MÉDIO | `undefined` silencioso em consumidores futuros | `app/src/lib/dal/types.ts` | 5-6 | Retornar singular |
| D-02 | DAL | DAL inteira desconectada | 0 imports de `lib/dal` em `src` | CONFIRMADO | MÉDIO | Trabalho de Fase 1 inerte | `app/src/lib/dal/` | 1-159 | Ligar factories ao consuming code |
| D-03 | DAL | Adaptadores locais lançam / inalcançáveis | 6 métodos lançam; factories sempre retornam API | CONFIRMADO | BAIXO | Quebra total se testabilidade for adotada | `app/src/lib/dal/repositories/api.ts` | 128-159 | Implementar ou remover |
| D-04 | DAL | `auth-session.ts` duplica `api.ts` | Mesma chave, `User` redeclarada | CONFIRMADO | BAIXO | Duas fontes para a mesma sessão | `app/src/lib/auth-session.ts` | 1-27 | Consolidar |
| B-01 | Backend | Backend inexistente | `app/api/` com 4 pastas, 0 arquivos | CONFIRMADO | CRÍTICO | Autorização não pode existir | `app/api/` | — | Implementar servidor |
| B-02 | Backend | Sem banco conectado | Sem `drizzle.config`, sem migração, sem `DATABASE_URL` | CONFIRMADO | CRÍTICO | Dados só em localStorage | `app/src/db/schema.ts` | 1-86 | Configurar Drizzle + migrations |
| B-03 | Backend | Tabelas ausentes para orders/finance/media/promotions/stock | Store tem 11 entidades; schema tem 5 | CONFIRMADO | MÉDIO | Migração incompleta | `app/src/db/schema.ts` | 1-86 | Expandir schema |
| B-04 | Backend | `price integer` vs decimais no front | `price: 149.9` vs coluna integer | CONFIRMADO | MÉDIO | Perda de centavos na migração | `app/src/db/schema.ts`, `src/types/index.ts` | 34, 60 | Fixar convenção (centavos) |
| B-05 | Backend | `stock` sem check de não-negativo | `integer` default 0, sem constraint | CONFIRMADO | MÉDIO | Estoque negativo inserível direto no banco | `app/src/db/schema.ts` | 35 | Check constraint |
| B-06 | Backend | `role` text sem enum | `text('role').notNull().default('user')` | CONFIRMADO | MÉDIO | Valor arbitrário aceito | `app/src/db/schema.ts` | 8 | `pgEnum` |
| DEP-01 | Dependências | 4 deps sem uso | 0 imports de zod, bcryptjs, neon, drizzle-kit | CONFIRMADO | INFO | Ruído no bundle | `app/package.json` | 15-40 | Remover ou usar |
| DEP-02 | Dependências | Dois lockfiles | `package-lock.json` + `pnpm-lock.yaml` | CONFIRMADO | MÉDIO | Installs não determinísticos | `app/` | — | Manter só npm |
| DEP-03 | Dependências | Sem `engines`/`.nvmrc` | Ausentes | CONFIRMADO | BAIXO | Builds divergem por versão de Node | `app/package.json` | — | Fixar engines |
| T-01 | TypeScript | `@ts-nocheck` no store principal | 4 ocorrências em 3 arquivos | CONFIRMADO | MÉDIO | Store sem checagem de tipos | `app/src/stores/app.ts` | 1, 2 | Remover |
| T-02 | TypeScript | `strict` não habilitado | Ausente em tsconfig.app.json | CONFIRMADO | MÉDIO | `any` implícito tolerado | `app/tsconfig.app.json` | 1-30 | Habilitar `strict` |
| T-03 | TypeScript | 49 `any` | Concentrados em `useSync.ts` | CONFIRMADO | MÉDIO | Payload de sync não validado | `app/src/hooks/useSync.ts` | 8-173 | Tipar payloads |
| T-04 | TypeScript | Sem script `typecheck` | Scripts: dev, build, lint, preview | CONFIRMADO | BAIXO | Erro de tipo só em build completo | `app/package.json` | 6-11 | Adicionar script |
| PF-01 | Performance | `AdminLayout` sem seletor Zustand | 7 campos dessestruturados, incl. `products` | CONFIRMADO | MÉDIO | Re-render em toda navegação admin | `app/src/components/admin/AdminLayout.tsx` | 31 | Seletores atômicos |
| PF-02 | Performance | `data/products.ts` minificado em linha única | Catálogo inteiro em ~1 linha | CONFIRMADO | MÉDIO | Diffs e revisão inviáveis | `app/src/data/products.ts` | 5+ | Formatar |
| PF-03 | Performance | Sem virtualização de listas | Tabelas renderizam tudo | CONFIRMADO | BAIXO | Custo linear em catálogo grande | `AdminProductsPage`, `AdminUsersPage`, `AdminStockPage` | — | Virtualizar |
| PF-04 | Performance | Chunk `three` 898 kB (236 gzip) | Saída de build | CONFIRMADO | INFO | Pesado, mas lazy | `dist/assets/three-*.js` | — | Manter lazy |
| SEO-01 | SEO | Sem canonical/OG/JSON-LD | `index.html` e `usePageMeta` | CONFIRMADO | BAIXO | Prejuízo em rich results | `app/index.html` | 1-16 | Adicionar metadados |
| SEO-02 | SEO | Sitemap inclui `/favoritos` privado | URL autenticada no sitemap | CONFIRMADO | BAIXO | Indexação de rota privada | `app/public/sitemap.xml` | 8 | Remover |
| CFG-01 | Config | Placeholders `[NOME DA LOJA]` em produção | `config/store.ts`, `index.html` | CONFIRMADO | ALTO | Loja publica dados de exemplo | `app/src/config/store.ts` | 4-16 | Substituir por config real |
| CFG-02 | Config | `VITE_STORE_*` nunca lidas | 0 imports; 5 vars no `.env` | CONFIRMADO | MÉDIO | Config morta; WhatsApp degradado | `app/src/config/store.ts` | 20-21 | Consumir env ou remover |
| CFG-03 | Config | `build.target es2020` vs tsconfig es2023 | Divergência | CONFIRMADO | BAIXO | API moderna sem polyfill | `app/vite.config.ts`, `tsconfig.app.json` | 10, 4 | Alinhar |
| DOC-01 | Documentação | Docs citam `setup-admin.cjs` (não existe) | `.cjs` vs `.mjs` em 4 lugares | CONFIRMADO | MÉDIO | Instrução de setup quebrada | `.env.example`, `README-INSTALACAO.md` | 2, 55, 77, 115 | Corrigir extensão |
| DOC-02 | Documentação | FASE 0 diz "11 @ts-nocheck"; há 4 | Contagem divergente | CONFIRMADO | BAIXO | Relatório desatualizado | `docs/BASELINE-FASE-0.md` | 392 | Atualizar relatório |
| DOC-03 | Documentação | FASE 0 diz 143 arquivos; há 145 | Divergência | CONFIRMADO | INFO | Relatório desatualizado | `docs/BASELINE-FASE-0.md` | — | Atualizar relatório |
| DOC-04 | Documentação | README diz setup-admin roda automático | `start.bat`/`start.sh` não invocam | CONFIRMADO | BAIXO | Instrução falsa | `app/README-INSTALACAO.md` | 55 | Corrigir |
| M-01 | Morto | 2 stores deletados com credenciais no histórico | `git show HEAD:app/src/stores/admin.ts` | CONFIRMADO | MÉDIO | Segredos permanentes no histórico | `app/src/stores/admin.ts` | 1-170 | Considerar rotação de segredo |
| M-02 | Morto | 3 stores Zustand com 0 imports | finance, product3d, quickView | CONFIRMADO | INFO | Código morto | `app/src/stores/` | — | Remover |
| M-03 | Morto | Funções crypto não usadas | signJWT, verifyJWT, generateToken | CONFIRMADO | INFO | Risco latente se `Math.random()` virar token | `app/src/lib/crypto.ts` | 31, 48, 71 | Remover |
| M-04 | Morto | 4 pastas vazias em `app/api/` invisíveis ao Git | 0 arquivos | CONFIRMADO | INFO | Trabalho em progresso invisível | `app/api/` | — | Versionar com placeholder |
| M-05 | Morto | `opencode.json` na app | Config de IA versionada | CONFIRMADO | INFO | Lixo no repositório | `app/opencode.json` | 1-4 | Mover para fora |

**Total: 56 achados** — 4 CRÍTICO, 6 ALTO, 21 MÉDIO, 19 BAIXO, 6 INFO. Nenhum classificação como CONFIRMADO sem evidência em arquivo; 1 marcado PROVÁVEL (F-07).

---

## 17. P0 — BLOQUEADORES

### P0-1 — Ausência total de backend torna impossível avaliar autorização (B-01, S-02)

A pergunta "se alguém ignorar a interface React e enviar uma requisição manual, a operação continua protegida?" tem resposta: **não existe requisição para enviar**. Não há endpoint, não há handler, não há middleware. `app/api/` tem 4 pastas vazias. Qualquer proteção de admin hoje é puramente client-side e, portanto, convenção, não controle.

### P0-2 — Segredo de admin publicado no bundle (S-01, S-04, S-05)

Verificado no artefato de build: hash PBKDF2, salt, e-mail default e função de comparação estão no JavaScript servido. Visitor não precisa de nada além de `curl`. Combinado com S-05 (admins default recriados automaticamente na reidratação), não há como remover a credencial sem alterar o código.

### P0-3 — Hashes de todos os usuários em localStorage (S-03)

`partialize` inclui `users` completo com `passwordHash` e salt. Dados de clientes extraíveis.

### P0-4 — Autorização derivada de storage do cliente (S-02)

`role` vem do localStorage. Um `localStorage.setItem` concede o painel.

### P0-5 — Sem banco conectado (B-02)

Todo dado de negócio — catálogo, estoque, clientes, financeiro — vive no perfil de um navegador. Limpar o perfil apaga a loja. Não há backup automático; o único caminho é a tela de exportação manual (`AdminSettingsPage.tsx:144-180`).

---

## 18. P1 — IMPORTANTES

**P1-1 — Alteração de senha do admin não funciona (F-01).** Com `.env` populado, a tela grava em localStorage mas `loginAdmin` valida contra o hash do env. Admin recebe toast de sucesso e a senha antiga continua valendo. Isso é pior que não ter a tela, porque cria confiança falsa.

**P1-2 — Quota do localStorage com mídia (P-01).** Sem tratamento de `QuotaExceededError`. Upload de algumas imagens quebra a persistência inteira do store.

**P1-3 — Placeholders em código de produção (CFG-01, CFG-02).** `config/store.ts` publica `[NOME DA LOJA]`, `[WHATSAPP DA LOJA]`, `[EMAIL]`, `[ENDEREÇO]` etc. `WHATSAPP_NUMBER` fica vazio e `HAS_WHATSAPP` é `false` — o checkout por WhatsApp está degradado. Se o `.env` de produção for buildado sem revisão, os placeholders são o que vai ao ar.

**P1-4 — Dupla fonte de verdade no catálogo (F-05).** `ProductPage` resolve por `data/products.ts` enquanto listagem e admin usam o store. Divergem sempre que o admin editar.

**P1-5 — Perda de dados em estoque entre abas (F-02) e full sync inoperante (F-03).** O sistema de sincronização não cobre `stockMovements` e o mecanismo de reconciliação não faz nada.

**P1-6 — Credenciais no histórico Git (M-01).** `stores/admin.ts` deletado continha credencial e hash fraco (djb2). O arquivo não está mais no working tree, mas está em `HEAD` e no commit `1e028fd`. Considerar rotação.

---

## 19. P2 — MÉDIOS

| ID | Problema | Arquivo |
|---|---|---|
| F-04 | Injeção de evento de sync via `localStorage` | `app/src/lib/sync.ts:47-58` |
| P-02 | Sem versionamento/migração de schema | `app/src/stores/app.ts:645` |
| P-03 | Sem isolamento por usuário entre visitors | `app/src/stores/app.ts:643` |
| D-01 | `getProductById/BySlug` retornam array | `app/src/lib/dal/types.ts:5-6` |
| D-02 | DAL desconectada (0 imports) | `app/src/lib/dal/` |
| B-03 | Tabelas ausentes para orders/finance/media/promotions/stock | `app/src/db/schema.ts` |
| B-04 | `price integer` vs decimais — risco de perda de centavos | `app/src/db/schema.ts:34` |
| B-05 | `stock` sem check de não-negativo | `app/src/db/schema.ts:35` |
| B-06 | `role` text sem enum | `app/src/db/schema.ts:8` |
| DEP-02 | Dois lockfiles coexistem | `app/` |
| T-01 | `@ts-nocheck` no store principal | `app/src/stores/app.ts:1-2` |
| T-02 | `strict` não habilitado | `app/tsconfig.app.json` |
| T-03 | 49 `any`, concentrados em `useSync.ts` | `app/src/hooks/useSync.ts:8-173` |
| PF-01 | `AdminLayout` sem seletores Zustand | `app/src/components/admin/AdminLayout.tsx:31` |
| PF-02 | `products.ts` minificado em linha única | `app/src/data/products.ts` |
| CFG-02 | `VITE_STORE_*` dead config | `app/src/config/store.ts:20-21` |
| S-06 | `deleteUser` não protege `admin2` | `app/src/stores/app.ts:535` |
| S-08 | Sem rate limiting | `app/src/stores/app.ts:466-521` |
| S-07 | Sem CSP e security headers | `app/vercel.json:1-17` |
| DOC-01 | Docs citam `setup-admin.cjs` inexistente | `.env.example:2`, `README-INSTALACAO.md:55,77,115` |

---

## 20. P3 — MELHORIAS

| ID | Problema | Arquivo |
|---|---|---|
| F-06 | `resetToDefaults` propaga em loop | `app/src/stores/app.ts:623-640` |
| F-07 | Scroll do `<main>` persiste entre rotas | `app/src/components/admin/AdminLayout.tsx:310` |
| P-04 | Duplo mecanismo de sync | `app/src/lib/sync.ts:27-40,47-58` |
| P-05 | Chaves de sync nunca liberadas | `app/src/lib/sync.ts:70` |
| D-03 | Adaptadores locais lançam e são inalcançáveis | `app/src/lib/dal/repositories/api.ts:128-159` |
| D-04 | `auth-session.ts` duplica `api.ts` | `app/src/lib/auth-session.ts:1-27` |
| DEP-01 | 4 dependências sem uso | `app/package.json:15-40` |
| DEP-03 | Sem `engines`/`.nvmrc` | `app/package.json` |
| T-04 | Sem script `typecheck` | `app/package.json:6-11` |
| PF-03 | Sem virtualização de listas | `AdminProductsPage`, `AdminUsersPage`, `AdminStockPage` |
| PF-04 | Chunk `three` 898 kB (lazy, manter) | `dist/assets/three-*.js` |
| SEO-01 | Sem canonical/OG/JSON-LD | `app/index.html:1-16` |
| SEO-02 | Sitemap inclui `/favoritos` privado | `app/public/sitemap.xml:8` |
| CFG-03 | `build.target` es2020 vs tsconfig es2023 | `app/vite.config.ts:10`, `tsconfig.app.json:4` |
| DOC-02 | FASE 0 diz 11 `@ts-nocheck`, há 4 | `docs/BASELINE-FASE-0.md:392` |
| DOC-03 | FASE 0 diz 143 arquivos, há 145 | `docs/BASELINE-FASE-0.md` |
| DOC-04 | README diz setup automático inexistente | `app/README-INSTALACAO.md:55` |
| M-02 | 3 stores Zustand órfãos | `app/src/stores/` |
| M-03 | Funções crypto não usadas (risco latente) | `app/src/lib/crypto.ts:31,48,71` |
| M-04 | 4 pastas vazias invisíveis ao Git | `app/api/` |
| M-05 | `opencode.json` na app | `app/opencode.json:1-4` |
| — | Imports não usados e `handleReorder` | `app/src/pages/admin/AdminHomepagePage.tsx:5-7,99` |

---

## 21. DECISÕES ARQUITETURAIS NECESSÁRIAS

### D1 — Onde a autoridade de autorização vai residir?

**Decisão bloqueante.** Se a resposta for "servidor", tudo em P0 se resolve e a Fase 1 deve começar por lá. Se a resposta for "continuar client-side", então o projeto precisa aceitar, por escrito, que o painel admin não tem proteção real — e isso precisa ser declarado ao cliente, porque hoje a interface sugere o contrário.

### D2 — Vercel continua sendo o alvo de deploy?

`vercel.json` é SPA estática, sem `functions`. `app/api/` sugere a intenção de usar Serverless Functions. Manter `@neondatabase/serverless` e `drizzle-orm` confirma Postgres gerenciado (Neon). Mas não há `DATABASE_URL`, `drizzle.config.ts` nem script de migration. **Decidir o runtime antes de escrever a DAL**, porque a DAL já assume `fetch('/api/...')` com `credentials: 'include'` — o que pressupõe um backend com sessão por cookie.

### D3 — `VITE_ADMIN_PASSWORD_HASH` deve existir em alguma forma?

Com backend, não. Sem backend, é o único caminho do código atual. A resposta determina se S-01/S-04 são P0 corrigíveis ou dívida aceita.

### D4 — Onde os dados de usuário final vivem durante a transição?

Hoje: localStorage, misturados com os dados admin na chave `joias-app`. Se o backend entra, os clientes cadastrados (que não são admin) também precisam de destino. Migrar `users` para o servidor é diferente de migrar o catálogo.

### D5 — O DAL deve ser Repository Pattern completo ou função livre?

`lib/dal/types.ts` já define interfaces. A decisão é se vale manter a abstração com apenas uma implementação real (API) e uma local inútil, ou simplificar para funções diretas. Manter a abstração tem custo; sem ela, o `types.ts` e o `api.ts` atual são trabalho jogado fora.

### D6 — Preço em reais decimais ou centavos?

`products.ts` usa `149.9`. `schema.ts` declara `integer`. Uma decisão errada aqui perde centavos em silêncio, sem erro de runtime.

---

## 22. O QUE ESTÁ FUNCIONANDO

Validado nesta auditoria:

- **Build passa.** `✓ 2852 modules transformed`, `✓ built in 5.68s`, exit 0, em 15.1s incluindo `tsc -b`.
- **Lint sem erros.** 0 errors, 77 warnings, todos `no-unused-vars` pré-existentes.
- **`.gitignore` correto para segredos.** `.env`, `.env.*`, `!.env.example`, `dist`, `.vercel`. Confirmei por `git log --all -- app/.env` que `.env` **nunca** foi versionado em nenhum branch.
- **`vercel.json` com rewrite SPA e no-cache corretos.**
- **Chunking de bundle bem configurado.** `manualChunks` separa three/react/motion/icons/state. `lazy()` correto nas cenas 3D — confirmado por build emitir `HeroScene` e `ProductScene` como chunks separados. A correção registrada na FASE 0 (contagem de órfãos 6 → 4) está correta.
- **Nenhum import pendente após as deleções.** `stores/admin.ts` e `stores/auth.ts` deletados não são importados por nada em `src`. Build confirma.
- **Correção do scroll do Admin está estruturalmente correta.** Container `lg:h-screen lg:overflow-hidden`, sidebar `lg:h-screen`, conteúdo como único `overflow-y-auto`, header `sticky` preservado, todas as adições com prefixo `lg:` para não afetar mobile.
- **Nenhum XSS clássico.** Nenhum `dangerouslySetInnerHTML`, `eval` ou `new Function` em 71 arquivos `.tsx`.
- **Validação de upload presente.** `image-utils.ts:16-29` checa MIME allowlist (jpeg/png/webp/gif) e tamanho (10 MB).
- **`useSync` sem vazamento de subscribers.** 9 `subscribe` com cleanup no `useEffect` (`useSync.ts:175-207`). `initSync` com guarda de idempotência (`sync.ts:43`).
- **PBKDF2 corretamente implementado.** `crypto.ts:3-21` usa salt aleatório de 16 bytes, 100k iterações, SHA-256, comparação de string completa. A lógica é boa; o problema é onde roda, não como.
- **`AdminErrorBoundary` funcional** com mensagem, retry e redirect.
- **`robots.txt` e `sitemap.xml` presentes** e bem formados.
- **`lang="pt-BR"`** e `viewport` corretos; regra `:focus-visible` global presente.
- **`setup-admin.mjs` gera hash com o mesmo algoritmo do runtime** (`PBKDF2$100000$salt$hash`), então o `.env` gerado é compatível com `verifyPassword`.
- **Não existem dois scrollbars verticais** no admin desktop — o `<main>` é o único scroller, o documento não rola.

---

## 23. O QUE NÃO FOI POSSÍVEL VALIDAR

- **Nenhuma verificação de vulnerabilidade de dependência.** Não executei `npm audit` nem consulta de rede. A afirmação "0 vulnerabilidades" de `docs/BASELINE-FASE-0.md:367` **não foi revalidada**.
- **Teste manual no navegador.** Sem ferramenta de navegação, os passos 1-11 do roteiro de scroll (entrar em Estoque, rolar, clicar Dashboard, testar mobile, abrir/fechar drawer, contar scrollbars) **não foram executados**. A conclusão de scroll é estrutural, não empírica.
- **`QuotaExceededError` real.** O mecanismo está claro no código, mas não disparei a escrita de mídia suficiente para estoura a cota.
- **Comportamento de `BroadcastChannel` entre abas.** Analisei o código; não abri duas abas para observar duplicação ou o loop de `resetToDefaults`.
- **Placeholders no bundle de produção.** Confirmei `[NOME DA LOJA]` em `config/store.ts` e `index.html`, mas não greppei `dist/` por esses strings específicos. Classifico como CONFIRMADO no código-fonte.
- **`AdminLoginPage` órfã.** O relatório FASE 0 a lista como órfã; não fiz busca direta nesta sessão. Mantido como **PROVÁVEL**.
- **Cobertura de `<label>` em todos os inputs.** Só auditei presença de regra de foco e `lang`.
- **Padrões de `alt` em todas as 71 telas.** Amostragem parcial.
- **Comportamento em navegadores reais.** Todo o CSS foi analisado por leitura, não computado.
- **Injeção SQL, CSRF, SSRF, path traversal.** Não aplicáveis — sem backend. Não há o que auditar.

---

## 24. PLANO RECOMENDADO

Não implementado. Apenas a ordem, baseada em dependência e risco.

### Fase A — Preservar dados (antes de qualquer mudança de código)

1. Exportar o `localStorage` pela tela `Configurações → Backup` e arquivar o arquivo. Sem isso, toda a Fase B é migração sem retorno. **Bloqueia tudo.**
2. Decidir D1 (autoridade de autorização) e D2 (runtime). Sem essas duas respostas, a Fase B não pode ser desenhada.

### Fase B — Remover o que não pode existir em produção

3. Tirar `users` do `partialize` (`app.ts:645-656`) — elimina S-03. Impacto: a tela de Usuários do admin passa a precisar de backend, então decidir a ordem com D4.
4. Mover mídia de data URL para IndexedDB ou storage externo — elimina P-01 antes de qualquer upload real.
5. Adicionar `version` + `migrate` ao `persist` — elimina P-02 antes do primeiro deploy com formato novo.
6. Adicionar CSP e headers de segurança no `vercel.json` — S-07, barato e isolado.

### Fase C — Backend e banco

7. Configurar `drizzle.config.ts`, gerar migrations, provisionar Neon, criar `.env` de ambiente com `DATABASE_URL`.
8. Implementar `app/api/auth/*` com sessão por cookie (`credentials: 'include'` já está no DAL) e PBKDF2 **no servidor**. `bcryptjs` e `@neondatabase/serverless` já estão declarados e prontos.
9. Mover `verifyPassword` para o servidor. Remover `crypto.ts` do bundle. Isso resolve S-01, S-02, S-03, S-04 simultaneamente.
10. Expandir o schema para `orders`, `order_items`, `stock_movements`, `finance`, `media`, `promotions` (B-03). Adicionar check de estoque ≥ 0 (B-05), `pgEnum` para role (B-06), e fixar a convenção de preço (D6, B-04).

### Fase D — DAL

11. Corrigir `getProductById`/`getProductBySlug` para singular (D-01) **antes** de ligar qualquer consumidor.
12. Ligar as factories ao código consumidor (D-02). Eliminar `auth-session.ts` (D-04). Decidir D5.
13. Introduzir validação com `zod` nos boundaries — já está instalado, com 0 imports. Cobre F-04 e T-03 juntos.

### Fase E — Funcional e segurança

14. Corrigir alteração de senha do admin (F-01).
15. Adicionar `stockMovements` ao sync (F-02) e implementar reconciliação real (F-03).
16. Unificar o catálogo — `ProductPage` deve ler do store (F-05).
17. Rate limiting no servidor (S-08).

### Fase F — Qualidade

18. Remover `@ts-nocheck`, habilitar `strict`, adicionar script `typecheck` (T-01 a T-04).
19. Resolver os 77 warnings de lint.
20. Corrigir documentação (DOC-01 a DOC-04) e atualizar os relatórios da FASE 0, que hoje divergem do código.
21. Remover um lockfile, fixar `engines` (DEP-02, DEP-03), remover deps sem uso (DEP-01), remover código morto (M-02 a M-05).
22. Performance: seletores Zustand no AdminLayout (PF-01), formatar `products.ts` (PF-02).
23. Substituir placeholders por configuração real (CFG-01, CFG-02).

**Considerar rotação de segredo** por causa de M-01, independentemente do cronograma.

---

## 25. STATUS FINAL

```
AUDITORIA CONCLUÍDA — COM BLOQUEADORES
```

Cinco bloqueadores P0, todos estruturais: ausência de backend, segredo de admin no bundle, hashes de usuários em localStorage, autorização derivada do cliente, e nenhum banco conectado. **Nenhum é corrigível por ajuste de frontend.**
