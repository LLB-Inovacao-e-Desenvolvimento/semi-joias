# Plano de Ação — Experiência 3D Interativa (PRD: `doc/prd-ajustes.md`)

**Objetivo:** implementar o MVP da experiência 3D de catálogo: modelo parte de posição inferior, sobe ao arrastar com rotação suave, estabiliza à direita do centro e, ao arrastar para a esquerda, revela o painel com nome, preço e aromas/atributos.

**Arquitetura-alvo (PRD §24):** `Product3DSection` (orquestra) · `Product3DViewer`/cena (canvas/modelo) · `ProductInfoPanel` (informações) · `Product3DInteraction` (gestos → progresso) · `Product3DConfig` (parâmetros) · `ProductFallback` (sem 3D).

**Máquina de estados (PRD §10):** `INITIAL → ENTERING → HERO → REVEALING → DETAILS`, com progresso normalizado 0..1 (PRD §23) controlando posição Y, posição X, rotação e revelação do painel.

## Fases

### Fase 0 — Recuperação do build
- [x] Restaurar `getBestSellers`, `getNewProducts`, `getPromotions` em `src/data/products.ts` (faltavam após regeneração do arquivo).
- [x] `tsc -b && vite build` passando (486.45 kB).

### Fase 1 — Configuração centralizada
- [x] `Product3DConfig.ts`: posições inicial/final, rotação, inclinação, referências de arraste, thresholds de encaixe, easing e helpers (`clamp`, `lerp`, `easeOutCubic`).

### Fase 2 — Componentes reutilizáveis
- [x] `Product3DSection.tsx`: orquestrador — estados, motion values, springs, hints, botões alternativos ao gesto.
- [x] `Product3DInteraction.tsx`: drag com pointer/touch → offset (eixo Y na entrada, eixo X na revelação).
- [x] `ProductInfoPanel.tsx`: nome, preço, descrição curta, notas/atributos, botão "Ver detalhes completos".
- [x] `ProductFallback.tsx`: imagem estática + badge quando WebGL/redução de movimento/dispositivo fraco.
- [x] `ProductScene.tsx` evoluído: rig em `useFrame` com interpolação contínua (sem saltos), sombra acompanhando o modelo; remoção de `OrbitControls`/`Float` (gesto controla).

### Fase 3 — Coreografia
- [x] `INITIAL`: modelo abaixo da área de destaque + hint "arraste para cima".
- [x] `ENTERING`: subida + rotação + inclinação interpoladas pelo progresso do gesto.
- [x] `HERO`: encaixe com spring à direita do centro, auto-rotação lenta, hint "arraste para a esquerda".
- [x] `REVEALING`/`DETAILS`: painel desliza (lateral em desktop, inferior em mobile), modelo recua à direita.
- [x] Limites de movimento (`dragConstraints` + `dragElastic: 0`) — RF-009.
- [x] Encaixe no estado mais próximo ao soltar (threshold 0.45) — fluxo PRD §6.

### Fase 4 — Responsividade
- [x] Desktop: painel lateral direito (largura limitada), hints no centro.
- [x] Mobile: painel como bloco inferior com slide vertical, gestos touch (`touch-none`).
- [x] Fallback de qualidade por dispositivo (memória/núcleos) — RNF-002.

### Fase 5 — Acessibilidade e fallback
- [x] Conteúdo essencial sempre no HTML (painel no DOM) — RNF-003, CA-005.
- [x] Botões alternativos ao gesto: "Detalhes" (sempre visível) e "Reiniciar" — PRD §16.
- [x] `prefers-reduced-motion` e ausência de WebGL → `ProductFallback` — RF-010, CA-007.
- [x] Âncora `#especificacoes` para os detalhes completos da página.

### Fase 6 — QA
- [x] `tsc -b --force` + `vite build` + lint sem erros.
- [x] Deploy Vercel + validação HTTP 200 (produção e chunks 3D) + critérios CA-001..CA-009 revisados.

### Fora do escopo do MVP (PRD §4)
- Asset real digitalizado (placeholder procedural atual), instrumentação/métricas, AR, configurador.