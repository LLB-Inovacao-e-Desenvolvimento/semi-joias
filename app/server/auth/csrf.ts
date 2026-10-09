/**
 * Analise de CSRF para a Fase B.
 *
 * Este arquivo e documentacao deliberada, nao codigo de execucao: a decisao
 * foi nao implementar token CSRF, e o raciocinio precisa ficar registrado
 * para ser revisavel.
 *
 * ── Modelo de ameaca ────────────────────────────────────────────────────────
 *
 * CSRF explora o fato de o navegador anexar cookies automaticamente a
 * requisicoes iniciadas por outra origem. O atacante nao precisa ler a
 * resposta; basta que a requisicao seja executada com as credenciais da
 * vitima. Isso exige que o atacante consiga-hosted uma pagina em outra
 * origem que dispare a requisicao.
 *
 * ── Superficie mutavel ──────────────────────────────────────────────────────
 *
 * Endpoints que alteram estado (todos POST ou DELETE, nenhum GET):
 *
 *   POST   /api/auth/login           cria sessao, grava cookie
 *   POST   /api/auth/logout          revoga sessao
 *   POST   /api/auth/register        cria usuario
 *   POST   /api/auth/password        altera senha, revoga sessoes
 *   GET    /api/auth/session         somente leitura
 *   GET    /api/admin/session        somente leitura
 *
 * O invariante que sustenta a decisao: **nenhum endpoint GET altera estado**.
 * Sem isso, `SameSite=Lax` seria insuficiente, porque Lax envia o cookie em
 * navegacao top-level (GET), e um atacante poderia disparar
 * `GET /api/auth/logout` via `<img src>` ou `window.open`.
 *
 * ── Estrategia adotada: SameSite=Lax ────────────────────────────────────────
 *
 * `SameSite=Lax` faz o navegador nao anexar o cookie em requisicoes
 * cross-site de metodos que nao sejam "seguros" (POST, PUT, PATCH, DELETE).
 * Como toda mutacao e POST ou DELETE, um formulario ou `fetch` cross-site
 * chega sem o cookie `joias_session`, o servidor responde 401 e nada acontece.
 *
 * Por que isso e suficiente aqui, e nao em qualquer app:
 *
 * 1. App e API nao compartilham host. O cliente e servido pela rewritestatic
 *    da Vercel e as Functions respondem em `/api/*` na MESMA origem. Nao ha
 *    CORS configurado, o que significa que o navegador bloqueia leitura
 *    cross-origin por padrao. Um atacante nao consegue nem ler a resposta.
 *
 * 2. A defesa nao depende do host. Se amanha a API migrar para outro dominio,
 *    SameSite continua barrando o POST cross-site. Nao ha validacao de Origin
 *    atrelada a uma allowlist que poderia ficar desatualizada.
 *
 * 3. `HttpOnly` impede que JavaScript leia o token, entao um XSS nao consegue
 *    extrai-lo para reenviar manualmente de outra origem.
 *
 * ── Limites honestos desta decisao ──────────────────────────────────────────
 *
 * SameSite protege contra CSRF cross-SITE, nao cross-ORIGIN. Um atacante
 * hospedado em outro subdominio do mesmo registrable domain (por exemplo, um
 * deploy de preview em `*.vercel.app`) e cross-origin mas same-site, e o
 * navegador trataria o cookie como candidato. No modelo atual isso nao abre
 * um vetor exploravel, porque:
 *
 *   - todo subdominio da Vercel exige conta na plataforma;
 *   - a resposta continua bloqueada pela SOP, entao o atacante nem confirma o
 *     efeito;
 *   - nenhum endpoint mutavel responde a GET.
 *
 * Ainda assim, e o risco residual mais relevante desta fase. A mitigacao
 * definitiva, se a superficie crescer, e Origin allowlist em `assertSameOrigin`
 * -- valida `Origin`/`Referer` contra a propria origem em todo request
 * mutavel, sem exigir token nem estado no cliente. Nao foi implementada aqui
 * por decisao explicita: adicionaria uma allowlist que precisa ser mantida em
 * sincronia com os dominios de producao e preview, o que e um novo modo de
 * falha (configuracao errada derruba o login) em troca de uma protecao que o
 * modelo atual ja cobre.
 *
 * O risco que SameSite NAO cobre, e que nenhum token CSRF cobriria, e XSS na
 * propria origem: com XSS, o codigo roda no contexto autorizado e pode fazer
 * qualquer `fetch` com credenciais. A mitigacao correta ali e CSP, que esta
 * fora do escopo da Fase B.
 */

/**
 * Documenta a politica aplicada aos endpoints mutaveis.
 *
 * Exportado como dado, e nao como funcao de validacao, para deixar explicito
 * que nao existe token CSRF: qualquer leitor que procure aqui um
 * `assertCsrfToken` recebe, no lugar, o porque de nao existir.
 */
export const CSRF_POLICY = {
  strategy: 'SameSite=Lax',
  requiresToken: false,
  requiresOriginCheck: false,
  /** Invariante obrigatorio para a estrategia se sustentar. */
  invariant: 'nenhum endpoint GET altera estado',
  mutableMethods: ['POST', 'PUT', 'PATCH', 'DELETE'] as const,
  /** Ameaca que esta decisao nao cobre. */
  notCovered: ['XSS na propria origem (mitigacao: CSP)', 'same-site cross-origin em subdominio'],
} as const
