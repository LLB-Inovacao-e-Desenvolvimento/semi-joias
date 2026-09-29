# FASE 0 — Baseline do Projeto Semi-Joias

**Data:** 2026-09-26
**Escopo:** estabelecer estado inicial reproduzível antes de qualquer refatoração arquitetural
**Commit de baseline:** `1e028fd1b7150de2454b56c2e59b3b2116d744bf`
**Branch:** `master`
**Alterações de comportamento da aplicação:** nenhuma

---

### DIAGNÓSTICO

Baseline **criado e verificado**. O projeto agora tem repositório Git, dependências instaladas de forma determinística e um build reproduzível.

Resultado objetivo: **o build passa, o lint passa com 86 avisos e 0 erros, e o typecheck não existe como script.** O projeto é mais saudável do que o mapeamento estático sugeria — compila e empacota sem falha. O que não existe é *rede de segurança*: nenhum script de typecheck, nenhum teste, e 11 arquivos com `@ts-nocheck` que anulam a checagem de tipos justamente onde está o painel administrativo.

Dois achados novos surgiram da execução real e **não** eram visíveis na análise estática:

1. **8 erros de runtime do tipo `jsx-no-undef`** — identificadores usados no JSX que não são importados. Exigem `ReferenceError` quando aquele trecho renderiza. Mascarados por `@ts-nocheck`.
2. **Correção de um erro meu:** `HeroScene.tsx` e `ProductScene.tsx` **não** são órfãos. A análise anterior procurou só `import { X } from` e não viu `lazy(() => import(...))`. O build emitiu chunks para ambos, o que prova a alcançabilidade. Contagem corrigida de 6 → 4 órfãos.

---

### AMBIENTE

| Item | Valor |
|---|---|
| Node | `v22.23.1` |
| npm | `10.9.8` |
| Gerenciador | npm |
| Versão declarada no `package.json` | ausente — não há campo `engines` nem `packageManager` |
| yarn | ausente |
| pnpm | `11.9.0` instalado, porém **não usado** pelo projeto (ver DEPENDÊNCIAS) |
| SO | win32 |
| Shell | Windows PowerShell 5.1 |

> ⚠️ `README-INSTALACAO.md:12` documenta Node `18.x`. O Vite 8 e o TypeScript 6 exigem Node moderno. O ambiente atual (22.23.1) é compatível; a documentação não é. **Não corrigido nesta fase.**

---

### GIT

| Item | Valor |
|---|---|
| Estado anterior | **Não era repositório.** `fatal: not a git repository` |
| Estado posterior | Repositório inicializado em `semi-joias--main/`, branch `master` |
| Identidade | Já configurada globalmente: `Lanz <lucas.lanza.me@protonmail.com>` |
| Arquivos no baseline | **143** |
| Commits | 1 (`1e028fd`) |

**Arquivos ignorados (`.gitignore`):**

| Padrão | Cobertura |
|---|---|
| `node_modules` | dependências |
| `dist`, `dist-ssr` | artefatos de build |
| `*.local` | arquivos locais genéricos |
| `.env`, `.env.*` | **secrets — ADICIONADO NESTA FASE** |
| `!.env.example` | exceção: o template de exemplo **é** versionado |
| `backup/` | **ADICIONADO NESTA FASE** — backups de dados locais |
| `*.tsbuildinfo` | **ADICIONADO NESTA FASE** — cache incremental do `tsc` |
| `logs`, `*.log`, `*-debug.log*` | logs |
| `.vscode/*`, `.idea`, `.DS_Store` | editor/so |
| `.vercel` | artefatos de deploy |

**Verificações de segurança do commit:**

| Verificação | Resultado |
|---|---|
| `app/.env` rastreado? | **NÃO** — correto |
| `app/.env` existe no disco? | SIM — **intacto, não alterado** |
| `app/.env.example` versionado? | SIM — correto |
| `node_modules` versionado? | NÃO — correto |
| `dist` versionado? | NÃO — correto |
| Valores de secret no commit? | NÃO — nenhum valor foi escrito em commit ou relatório |

---

### DEPENDÊNCIAS

| Item | Valor |
|---|---|
| Lockfiles presentes | **2** — `package-lock.json` (91.311 B, 19/09/2026) e `pnpm-lock.yaml` (62.216 B, 24/09/2026) |
| **Lockfile considerado oficial** | **`package-lock.json`** |
| Instalação | `npm ci` |
| Resultado | **SUCESSO** — `added 125 packages, and audited 126 packages in 11s` |
| Vulnerabilidades | **0** |
| Versões atualizadas | **NENHUMA.** `npm ci` instala estritamente o que está no lockfile |
| `node_modules` resultante | 103 diretórios de pacote, 301,2 MB |

**Justificativa para `package-lock.json` como oficial — CONFIRMADO:**

| Evidência | Local |
|---|---|
| `npm install` é o comando de instalação do launcher Windows | `start.bat:53` |
| `npm` é o gerenciador verificado e exigido pelo launcher | `start.bat:24-32`, `start.sh:25` |
| O Dockerfile de exemplo usa `npm ci` | `README-INSTALACAO.md:222` |
| A documentação de uso usa exclusivamente `npm run` | `README-INSTALACAO.md:190,195,204,212,224` |
| Não há campo `packageManager` no `package.json` | `package.json` |
| Nenhum script referencia `pnpm` | `package.json:6-11` |

**Problema registrado, NÃO corrigido:** `pnpm-lock.yaml` é o arquivo **mais recente** (24/09 vs 19/09), sugerindo uso recente de pnpm por alguém, mas nenhuma ferramenta do projeto o invoca. Manter os dois lockfiles é risco de resolução não determinística: `npm ci` e `pnpm install --frozen-lockfile` podem produzir árvores diferentes. **A remoção do lockfile não oficial deve ser decidida pelo proprietário** — fora do escopo desta fase.

---

### TYPECHECK

| Item | Valor |
|---|---|
| Comando | `npm run typecheck` |
| Resultado | **FALHA — script inexistente** |
| Erro | `npm error Missing script: "typecheck"` |

**Scripts existentes em `package.json` (lista completa, nada inventado):**

| Script | Comando |
|---|---|
| `dev` | `vite` |
| `build` | `npx --max-old-space-size=8192 tsc -b && npx --max-old-space-size=8192 vite build` |
| `lint` | `oxlint` |
| `preview` | `vite preview` |

**Não existe:** `test`, `typecheck`, `format`, `clean`.

**Onde o typecheck realmente acontece:** dentro de `npm run build`, via `tsc -b` (build references sobre `tsconfig.app.json` e `tsconfig.node.json`). Ele **passou sem erros** — mas o resultado tem peso baixo, porque:

- `tsconfig.app.json:23-24` define `noUnusedLocals: false` e `noUnusedParameters: false`
- `tsconfig.app.json` **não define `strict`**
- **11 arquivos têm `@ts-nocheck`**, entre eles `src/stores/app.ts` e 7 páginas administrativas

Ou seja: o typecheck "verde" cobre menos do que aparenta. **Não corrigido nesta fase.**

**Referências a arquivos inexistentes — registradas, não corrigidas:**

| Referência | Local | Alvo | Existe? |
|---|---|---|---|
| `npm run typecheck` | `README-INSTALACAO.md:196,242` | script inexistente | **NÃO** |
| `node setup-admin.cjs` | `start.bat:39`, `start.sh:38`, `README-INSTALACAO.md:55,77,80,115`, `.env.example:2` | `setup-admin.mjs` existe | **NÃO** |
| `node backup.js` | `README-INSTALACAO.md:161` | arquivo inexistente | **NÃO** |

---

### LINT

| Item | Valor |
|---|---|
| Comando | `npm run lint` (`oxlint`) |
| Resultado | **EXECUTA COM SUCESSO** |
| Total de avisos | **86** |
| Erros | **0** |
| Exit code | 0 (avisos não reprovam) |

**Distribuição por regra:**

| Regra | Ocorrências | Gravidade |
|---|---|---|
| `eslint(no-unused-vars)` | 72 | Ruído — import/variável não usada |
| `react(jsx-no-undef)` | **8** | **ALTA — ver abaixo** |
| `react-hooks(exhaustive-deps)` | 6 | Média — efeito com dependência faltando |

**Os 8 `jsx-no-undef` são bugs reais de runtime — CONFIRMADO:**

| Arquivo | Linha | Identificador não definido |
|---|---|---|
| `src/pages/admin/AdminUsersPage.tsx` | 232 | `X` |
| `src/pages/ProfilePage.tsx` | 429 | `Bell` |
| `src/pages/admin/AdminStockPage.tsx` | 261 | `ArrowUpDown` |
| `src/pages/admin/AdminPromotionsPage.tsx` | 150 | `CheckCircle` |
| `src/pages/admin/AdminPromotionsPage.tsx` | 150 | `AlertCircle` |
| `src/pages/OrdersPage.tsx` | 371 | `CreditCard` |
| `src/pages/admin/AdminProductsPage.tsx` | 229 | `Filter` |
| `src/pages/admin/AdminProductsPage.tsx` | 234 | `AnimatePresence` |

Cada um lança `ReferenceError` no navegador quando aquele trecho JSX renderiza. Todos os arquivos envolvidos têm `@ts-nocheck`, exceto `ProfilePage.tsx` — por isso o `tsc` não reclamou. **Não corrigidos nesta fase.**

---

### BUILD

| Item | Valor |
|---|---|
| Comando | `npm run build` |
| Resultado | **SUCESSO — exit code 0** |
| Tempo | 7,76 s |
| Módulos transformados | 2.851 |
| `dist` gerado | **55 arquivos, 2,48 MB** |
| `node_modules` | criado, 301,2 MB |

**Tamanho dos chunks:**

| Chunk | Tamanho | Gzip |
|---|---|---|
| `three-Gode26OA.js` | **898,02 kB** | 236,05 kB |
| `index-BmUMYAHK.js` | 428,02 kB | 84,31 kB |
| `react-vendor-DYcSdcHP.js` | 227,99 kB | 73,36 kB |
| `motion-CV_oQrMo.js` | 142,31 kB | 46,28 kB |
| `index-B9qTobpm.css` | 105,40 kB | 15,96 kB |
| `icons-BqP0P4EL.js` | 28,27 kB | 10,10 kB |
| `ProductScene-Nmq0U4Eu.js` | 6,73 kB | 2,06 kB |
| `state-nT3Jf9Jl.js` | 4,35 kB | 1,84 kB |
| `HeroScene-DvUTchGx.js` | 2,68 kB | 1,16 kB |
| `rolldown-runtime-DwynqlJ6.js` | 0,71 kB | 0,42 kB |
| 39 fontes (`.woff`/`.woff2`) | ~540 kB | — |
| **Total JS** | **~1,70 MB** | **~455 kB** |

**Warnings do build:**

| Tipo | Texto | Interpretação |
|---|---|---|
| `INEFFECTIVE_DYNAMIC_IMPORT` | `src/lib/sync.ts is dynamically imported by src/components/providers/SyncProvider.tsx but also statically imported by src/hooks/useSync.ts, src/stores/app.ts` | Confirma a duplicação do módulo de sincronização: importado de 3 formas |
| `PLUGIN_TIMINGS` | `Your build spent 78% of 7.8s inside plugin hooks` | `vite:terser renderChunk` (9 chamadas) domina o tempo. Informativo |
| **Nenhum aviso de tamanho de chunk** | — | `vite.config.ts:45` define `chunkSizeWarningLimit: 1000`, acima dos 898 kB do chunk `three`. **O limite mascara o alerta** |

**Dependências opcionais — CONFIRMADO:**

`package.json:29-31` declara apenas `@rolldown/binding-win32-x64-msvc`. O projeto distribui `start.sh` para macOS/Linux, onde esse binding não existe e o rolldown precisará do binário específico da plataforma. O `optionalDependencies` deveria cobrir todas. **Não corrigido nesta fase.**

---

### SEGURANÇA

> Nenhum valor de secret é reproduzido aqui. Apenas localizações.

| # | Local | Tipo | Risco |
|---|---|---|---|
| S-01 | `app/.env` | Arquivo real com 6 chaves, incluindo `VITE_ADMIN_PASSWORD_HASH` preenchido | **CRÍTICO.** Fora do Git agora, mas o arquivo está na pasta do projeto. Se o `git init` ocorrer antes da regra de ignore, é publicado |
| S-02 | `app/src/stores/app.ts:203` | Hash de senha **embutido no código-fonte** | **CRÍTICO.** Entra no bundle por `import.meta.env` e é distribuído |
| S-03 | `app/src/stores/app.ts:216` | Segundo hash de senha embutido | **CRÍTICO.** Idem |
| S-04 | `app/src/stores/app.ts:202,204-208,215,217-221` | Credenciais de administrador default hardcoded | **CRÍTICO.** Autenticação trivial |
| S-05 | `app/src/stores/app.ts:270,468,629,669,672` | Referências às credenciais default (estado inicial, login, reset, re-hidratação) | **CRÍTICO.** Os admins default são reinseridos a cada reidratação — trocar senha no painel é no-op |
| S-06 | `app/src/stores/admin.ts:33-34,64,90,98,170` | Segundo conjunto de credenciais default, em código órfão | **ALTO.** Ainda no repositório e no histórico |
| S-07 | `app/src/stores/app.ts:480-481` | Leitura de `VITE_ADMIN_EMAIL` / `VITE_ADMIN_PASSWORD_HASH` | **ALTO.** Verifica o hash no cliente |
| S-08 | `app/src/pages/LoginPage.tsx:41,67,189` e `app/src/pages/admin/AdminSettingsPage.tsx:93,110` | Mesma leitura de env, em componentes | **ALTO.** Idem |
| S-09 | `app/src/components/auth/ProtectedRoute.tsx:11-18,57-64,74-81` | Autorização derivada de `role` vindo do `localStorage` | **CRÍTICO.** Bypass: escrever `{"role":"admin"}` no console concede o painel |
| S-10 | `app/src/stores/app.ts:58,649,652` e `app/src/pages/LoginPage.tsx:60`, `app/src/pages/RegisterPage.tsx:59` | `passwordHash` de todos os usuários persistido em `localStorage` | **CRÍTICO.** Hash + salt extraíveis para força bruta offline |
| S-11 | `app/start.bat:90` | `vite preview --host` expõe a porta 3000 na rede local sem TLS | **MÉDIO.** Qualquer dispositivo da LAN alcança `/admin` |
| S-12 | `app/vercel.json` | Apenas `Cache-Control`; sem CSP, sem `X-Frame-Options`, sem `Referrer-Policy` | **MÉDIO** |

**Nada foi alterado ou removido nesta fase.**

---

### DADOS

| Item | Valor |
|---|---|
| Backup realizado | **NÃO** |
| Localização prevista | `app/backup/` — criado e **ignorado pelo Git** |
| Conteúdo preservado | Nenhum. O `localStorage` **não foi apagado nem modificado** |

**Por que não foi possível gerar o backup por linha de comando:**

O `localStorage` vive no perfil do navegador, não no sistema de arquivos. Não há processo de linha de comando neste projeto que o leia. O mecanismo de exportação previsto no próprio código é a tela `Configurações → Backup` (`src/pages/admin/AdminSettingsPage.tsx:144-180`), que roda dentro do navegador.

**O que foi feito:** criei `app/backup/COMO-GERAR-BACKUP.md` com o procedimento manual completo — pré-requisitos, caminho da tela, o que o JSON deve conter, como validar, e o aviso de que o arquivo exportado **contém hashes de senha dos clientes** e deve ser tratado como dado sensível.

**Ação manual pendente,owner:** abrir a aplicação no navegador onde o admin realmente trabalha e exportar o backup antes de qualquer mudança. Enquanto isso não ocorrer, **todo o trabalho das próximas fases é irreversível** — não existe cópia de segurança do catálogo.

| Chave do JSON a preservar | Origem |
|---|---|
| `products` | `AdminSettingsPage.tsx:147` |
| `categories` | `AdminSettingsPage.tsx:148` |
| `homepage` | `AdminSettingsPage.tsx:149` |
| `users` | `AdminSettingsPage.tsx:150` |
| `finance` | `AdminSettingsPage.tsx:151` |
| `promotions` | `AdminSettingsPage.tsx:152` |
| `stockMovements` | `AdminSettingsPage.tsx:153` |

> A importação de um backup (`AdminSettingsPage.tsx:174-180`) **não deve ser testada** até a Fase 1 definir o procedimento de migração — sobrescreveria o estado atual.

---

### TESTES

| Item | Valor |
|---|---|
| Existentes | **NENHUM** |
| Quantidade | **0** |
| Executados | Nada a executar |
| Script `test` | Inexistente em `package.json` |
| Runner configurado | Nenhum — sem `vitest`, `jest`, `playwright` ou equivalente |
| Arquivos `*.test.*` / `*.spec.*` | 0 |

**Nenhum teste foi criado nesta fase**, conforme instrução.

---

### PROBLEMAS PRÉ-EXISTENTES

| # | Problema | Arquivo | Linha | Classificação | Impacto |
|---|---|---|---|---|---|
| P-01 | `jsx-no-undef`: `X` não importado | `src/pages/admin/AdminUsersPage.tsx` | 232 | CONFIRMADO | `ReferenceError` ao renderizar a área de usuários |
| P-02 | `jsx-no-undef`: `Bell` não importado | `src/pages/ProfilePage.tsx` | 429 | CONFIRMADO | `ReferenceError` na página de conta |
| P-03 | `jsx-no-undef`: `ArrowUpDown` não importado | `src/pages/admin/AdminStockPage.tsx` | 261 | CONFIRMADO | `ReferenceError` no gerenciamento de estoque |
| P-04 | `jsx-no-undef`: `CheckCircle` e `AlertCircle` não importados | `src/pages/admin/AdminPromotionsPage.tsx` | 150 | CONFIRMADO | `ReferenceError` no gerenciamento de promoções |
| P-05 | `jsx-no-undef`: `CreditCard` não importado | `src/pages/OrdersPage.tsx` | 371 | CONFIRMADO | `ReferenceError` em pedidos |
| P-06 | `jsx-no-undef`: `Filter` e `AnimatePresence` não importados | `src/pages/admin/AdminProductsPage.tsx` | 229, 234 | CONFIRMADO | `ReferenceError` na lista de produtos |
| P-07 | Script `typecheck` inexistente, mas documentado | `package.json` / `README-INSTALACAO.md` | 196, 242 | CONFIRMADO | Não há verificação de tipos pelo caminho documentado |
| P-08 | `tsconfig.app.json` sem `strict` | `tsconfig.app.json` | — | CONFIRMADO | Checagem de tipos permissiva; erros escapam |
| P-09 | 11 arquivos com `@ts-nocheck` | `src/stores/app.ts` e 7 páginas admin, `OrdersPage.tsx`, `ProfilePage.tsx` | 1-2 (app.ts) | CONFIRMADO | Todo o painel admin fora da checagem de tipos |
| P-10 | `set` fora de escopo nos subscribers de sync | `src/stores/app.ts` | 677-700 | CONFIRMADO | `ReferenceError` ao primeiro evento; sincronização inoperante |
| P-11 | Hashes de senha default no código-fonte | `src/stores/app.ts` | 203, 216 | CONFIRMADO | Administradores default entram no bundle |
| P-12 | Credenciais default reinseridas na re-hidratação | `src/stores/app.ts` | 669-673 | CONFIRMADO | Trocar a senha do admin é no-op |
| P-13 | Autorização derivada de `localStorage` | `src/components/auth/ProtectedRoute.tsx` | 11-18, 57-64, 74-81 | CONFIRMADO | Bypass trivial de painel administrativo |
| P-14 | `passwordHash` de usuários em `localStorage` | `src/stores/app.ts` | 649, 652 | CONFIRMADO | Hashes extraíveis para ataque offline |
| P-15 | `.env` real presente na pasta do projeto | `app/.env` | — | CONFIRMADO | Risco de publicação se o ignore falhar |
| P-16 | Dois lockfiles concorrentes | `package-lock.json` / `pnpm-lock.yaml` | — | CONFIRMADO | Resolução de dependências não determinística |
| P-17 | `pnpm-lock.yaml` mais recente que `package-lock.json`, sem uso pelo projeto | `pnpm-lock.yaml` | — | PROVÁVEL | Indica workflow divergente não documentado |
| P-18 | `setup-admin.cjs` referenciado, mas o arquivo é `.mjs` | `start.bat`, `start.sh`, `README-INSTALACAO.md`, `.env.example` | 39, 38, 55-115, 2 | CONFIRMADO | Primeira execução em máquina limpa falha com `MODULE_NOT_FOUND` |
| P-19 | `backup.js` referenciado na documentação, inexistente | `README-INSTALACAO.md` | 161 | CONFIRMADO | Instrução de backup automatizado é inválida |
| P-20 | `chunkSizeWarningLimit: 1000` acima do chunk `three` de 898 kB | `vite.config.ts` | 45 | CONFIRMADO | Alerta de tamanho mascarado |
| P-21 | `optionalDependencies` só para win32-x64 | `package.json` | 29-31 | CONFIRMADO | `start.sh` em macOS/Linux pode falhar ao instalar |
| P-22 | `INEFFECTIVE_DYNAMIC_IMPORT` em `lib/sync.ts` | `src/components/providers/SyncProvider.tsx` | 12 | CONFIRMADO | Confirma import triplo do módulo de sincronização |
| P-23 | Node 18 documentado, Vite 8 exige Node moderno | `README-INSTALACAO.md` | 12 | PROVÁVEL | Instrução de instalação pode falhar |
| P-24 | 72 `no-unused-vars` | 20 arquivos | — | CONFIRMADO | Ruído; mascara problemas reais no lint |
| P-25 | 6 `exhaustive-deps` | `ProtectedRoute.tsx:13,59,76`, `LoginPage.tsx:25`, `ProductPage.tsx:89`, `AdminQRCodePage.tsx:69` | — | CONFIRMADO | Efeitos com dependências faltando |
| P-26 | Dependência `zod` declarada e nunca importada | `package.json` | 26 | CONFIRMADO | Pacote instalado sem uso |
| P-27 | 4 arquivos órfãos, incluindo 2 stores de auth/financeiro | `src/stores/auth.ts`, `admin.ts`, `finance.ts`, `AdminLoginPage.tsx` | — | CONFIRMADO | Código morto com credenciais embutidas no histórico |
| P-28 | Chunk `three` de 898 kB | `dist/assets/three-Gode26OA.js` | — | CONFIRMADO | ~236 kB gzip no cliente |

---

### ARQUIVOS ALTERADOS

**Nenhum arquivo de código-fonte, configuração de build ou dependência foi alterado.**

| # | Arquivo | Ação | Justificativa |
|---|---|---|---|
| 1 | `.git` (diretório) | **criado** | Repositório inexistente |
| 2 | `app/.gitignore` | **modificado** | Adicionadas 4 regras: `.env`, `.env.*`, `!.env.example`, `backup/`, `*.tsbuildinfo`. Imprescindível para impedir commit de secrets |
| 3 | `app/backup/COMO-GERAR-BACKUP.md` | **criado** | Procedimento de backup. Diretório ignorado pelo Git |
| 4 | `app/node_modules/` | **criado** | `npm ci` |
| 5 | `app/dist/` | **recriado** | `npm run build` |
| 6 | `app/node_modules/.tmp/tsconfig.*.tsbuildinfo` | **criado** | `tsc -b` |
| 7 | `docs/DIAGNOSTICO-ARQUITETURA.md` | **modificado** | Correção da contagem de órfãos (6 → 4) |
| 8 | `docs/MAPEAMENTO-FRONTEND-DAL.md` | **modificado** | Correção da contagem de órfãos (6 → 4) |

**Verificado após o build:** `git status --porcelain` retorna vazio — nenhum arquivo rastreado foi alterado por `npm ci`, `tsc -b` ou `vite build`.

**Não alterados:** nenhum arquivo em `app/src`, nenhum `package.json`, nenhum `tsconfig*.json`, nenhum `vite.config.ts`, nenhum `start.*`, nenhum `vercel.json`, nenhum `setup-admin.mjs`, nenhum lockfile.

---

### COMMIT

| Item | Valor |
|---|---|
| Hash | `1e028fd1b7150de2454b56c2e59b3b2116d744bf` |
| Curto | `1e028fd` |
| Branch | `master` |
| Mensagem | `chore: baseline do estado atual do projeto Semi-Joias (FASE 0)` |
| Arquivos versionados | 143 |
| Contém `.env` | **NÃO** |
| Contém `node_modules` / `dist` | **NÃO** |

Comando de reprodução:

```
git clone <repo> && cd app && npm ci && npm run lint && npm run build
```

---

### CONCLUSÃO

**1. O projeto possui baseline reproduzível?**
**SIM.** Repositório Git com 143 arquivos versionados, identidade de commit funcionando, `package-lock.json` como lockfile oficial, `npm ci` determinístico (125 pacotes, 0 vulnerabilidades) e build que conclui com exit 0. Falta apenas o backup do `localStorage`, que depende de ação manual no navegador.

**2. O build atual funciona?**
**SIM.** `npm run build` conclui em 7,76 s, 2.851 módulos, exit 0, 55 arquivos em `dist/` (2,48 MB). Único aviso estrutural: `INEFFECTIVE_DYNAMIC_IMPORT` em `lib/sync.ts`. Nenhum aviso de tamanho, porque o limite de 1.000 kB mascara o chunk `three` de 898 kB.

**3. Typecheck funciona?**
**NÃO COMO SCRIPT.** `npm run typecheck` retorna `Missing script`. A checagem existe apenas dentro do `build` (`tsc -b`) e passa — mas `tsconfig.app.json` não usa `strict` e 11 arquivos têm `@ts-nocheck`, cobrindo justamente todo o painel administrativo. O resultado é pouco representativo.

**4. Lint funciona?**
**SIM**, com ressalvas. `oxlint` executa, exit 0, **86 avisos e 0 erros**. Do ponto de vista do pipeline é um verde, mas entre os avisos estão **8 `jsx-no-undef` que são bugs reais de runtime**. Um lint que só produz avisos e não reprova não serve de gate.

**5. Existe risco conhecido antes da próxima fase?**
**SIM, três:**

- **Sem backup de dados.** O catálogo, estoque, promoções e clientes vivem só no `localStorage` de um navegador. Se esse perfil for limpo, a perda é total e sem recuperação. As próximas fases tocam exatamente o código que escreve esses dados.
- **8 bugs de runtime mascarados.** `jsx-no-undef` em 5 arquivos, vários atrás de `@ts-nocheck`. Não aparecem nem no build nem no typecheck. Vão se agravar quando o fluxo de dados mudar.
- **Sincronização quebrada em runtime.** `set` fora de escopo em `app.ts:677-700` lança `ReferenceError` ao primeiro evento e aborta os listeners seguintes. Se alguém testar multi-aba durante a migração, vai concluir que a refatoração quebrou algo que já estava quebrado.

**6. Quais problemas devem ser corrigidos antes da DAL?**

Em ordem de prioridade:

| Prioridade | Ação | Por quê |
|---|---|---|
| **1** | Gerar o backup do `localStorage` (`app/backup/COMO-GERAR-BACKUP.md`) | **Bloqueia tudo.** Sem ele, a migração é um sem retorno |
| **2** | Adicionar o script `typecheck` e remover os 11 `@ts-nocheck` | A DAL vai introduzir async e estado remoto. Sem checagem de tipos, cada erro de tipo aparece em runtime |
| **3** | Transformar os 8 `jsx-no-undef` em erro de build | Já são bugs; a migração aumenta a chance de serem atingidos |
| **4** | Decidir o lockfile oficial e remover o outro | Duas resolutions concorrentes tornam o ambiente não reproduzível |
| **5** | Corrigir omissões de `start.bat`/`start.sh` (`setup-admin.cjs`) | Bloqueia instalação limpa — justamente o que a FASE 0 deveria validar |
| **6** | Introduzir baseline de lint e CI | 86 avisos precisam de teto, senão a lista só cresce |
| **7** | Mover os secrets para fora do bundle (`app.ts:203,216`, `app.ts:480-481`) | A DAL não pode carregar hash de senha para o cliente. Este é o ponto onde a correção deixa de ser opcional |

**Sequenciamento recomendado:** itens 1 e 5 antes de qualquer mudança de código; itens 2 e 3 antes de escrever a primeira linha da DAL; itens 6 e 7 podem acompanhar a Fase 1.

**O que deliberadamente NÃO foi feito nesta fase:** nenhuma correção, nenhuma remoção, nenhuma refatoração, nenhuma atualização de dependência, nenhum teste criado, nenhum backend, nenhum banco, nenhuma DAL. O estado do código-fonte é exatamente o que existia antes.
