# PRD — Experiência 3D para Catálogo de Perfumes

## Implementação de Produto 3D Interativo

Catálogo de perfumes e joias • Experiência visual com modelo 3D • Documento de implementação

**Status:** Especificação inicial refinada  
**Escopo:** MVP visual, responsivo e preparado para evolução

**Objetivo central:** transformar a apresentação de um produto estático em uma interação curta, elegante e controlada.

## 1. Resumo executivo

Implementar uma experiência 3D simples em uma página de catálogo de perfumes/joias. O produto será representado por um modelo 3D de referência inicialmente genérico, podendo posteriormente ser substituído pelo modelo digitalizado do perfume real. A interação principal acontece por arraste: o objeto parte visualmente de uma posição inferior, sobe para a área de destaque, executa pequenas rotações e se estabiliza levemente à direita do centro. Ao continuar o gesto para a esquerda, a interface revela informações do produto, como nome, preço, aromas, essências e demais atributos.

A experiência não tem como objetivo ser um configurador 3D complexo. O 3D funciona como elemento de storytelling visual, reforço de percepção de produto e transição para o conteúdo comercial.

## 2. Contexto e intenção

- **Fato:** o catálogo utilizará modelos 3D para representar produtos.
- **Fato:** o primeiro modelo pode ser qualquer objeto de referência; o perfume real será digitalizado posteriormente.
- **Fato:** o movimento desejado inclui subida, pequenas rotações e deslocamento para a direita.
- **Fato:** o arraste para a esquerda deve revelar informações do produto.
- **Inferência:** a interação deve ser curta e elegante, evitando transformar o catálogo em uma ferramenta técnica de visualização.
- **Assunção:** o MVP será implementado em uma página web moderna, com suporte a mouse e toque.
- **A definir:** framework atual do site, formato definitivo do modelo 3D, quantidade de produtos, identidade visual, métricas e dispositivos-alvo prioritários.

## 3. Objetivos

**Objetivo principal:** criar uma apresentação de produto memorável, mantendo a navegação simples e o desempenho adequado.

### Objetivos secundários

- Dar destaque visual ao produto sem exigir interação complexa.
- Criar uma transição natural entre visualização e informações comerciais.
- Permitir substituição do modelo genérico por um modelo digitalizado real.
- Manter a experiência utilizável em desktop e mobile.
- Estabelecer uma arquitetura reutilizável para vários perfumes/joias.

## 4. Fora do escopo do MVP

- Editor de materiais, cores ou componentes do produto.
- Zoom técnico com controle avançado.
- Múltiplos modelos simultaneamente na mesma interação.
- Animações físicas complexas.
- Realidade aumentada/AR.
- Sistema completo de e-commerce, checkout ou pagamento.
- Digitalização automática do perfume; o modelo será fornecido por pipeline externo.

## 5. Experiência desejada

A experiência deve parecer uma pequena cena de apresentação de produto. O usuário não deve precisar aprender controles. O gesto deve produzir uma resposta visual clara e previsível.

### 5.1 Estado inicial

- O modelo aparece parcialmente abaixo da área principal da tela.
- Pode existir uma pequena indicação visual de que há uma interação disponível.
- O restante da página permanece visualmente limpo.

### 5.2 Gesto de arraste

- Ao iniciar o arraste, o modelo começa a subir.
- Durante a subida, executa rotações suaves em torno do eixo vertical e, opcionalmente, pequenas inclinações.
- O movimento deve ser interpolado, sem saltos.
- Ao atingir o ponto de destaque, o modelo fica aproximadamente do centro para a direita.

### 5.3 Revelação de informações

- Ao arrastar mais para a esquerda, a composição muda de prioridade: o produto permanece visível enquanto o painel de informações entra em cena.
- O painel deve apresentar primeiro os dados essenciais; detalhes secundários podem aparecer em seguida.
- A interação deve ter um limite para evitar que o usuário desloque o objeto indefinidamente.

## 6. Fluxo de interação proposto

| Etapa | Ação | Resultado |
|---|---|---|
| 1 | Página carregada | Modelo em posição inicial inferior; cena pronta para interação. |
| 2 | Usuário arrasta para cima/direita | Modelo sobe e inicia rotação controlada. |
| 3 | Usuário continua o gesto | Modelo aproxima-se da posição de destaque à direita. |
| 4 | Usuário arrasta para a esquerda | Painel de informações começa a ser revelado. |
| 5 | Usuário solta | Estado mais próximo é mantido ou suavemente encaixado. |
| 6 | Usuário repete/inverte gesto | Interface retorna ou ajusta a posição conforme limites definidos. |

## 7. Arquitetura funcional

A implementação deve separar dados do produto, modelo 3D, motor de interação e camada visual. Isso permite trocar perfume, preço, aromas ou arquivo 3D sem reescrever a experiência.

| Componente | Responsabilidade |
|---|---|
| **Product Data** | Nome, preço, descrição, aromas, essências, imagem de apoio, SKU e demais atributos. |
| **3D Asset** | Arquivo do modelo, materiais, escala, orientação inicial, ponto de origem e configurações de renderização. |
| **3D Viewer** | Renderização do objeto, câmera, iluminação e carregamento do asset. |
| **Interaction Controller** | Interpreta mouse/touch, calcula progresso do gesto e atualiza o estado da cena. |
| **Presentation Layer** | Textos, preço, atributos e animações de entrada/saída do painel. |
| **Performance Layer** | Lazy loading, compressão, fallback, monitoramento e redução de qualidade quando necessário. |

## 8. Requisitos funcionais

- **RF-001:** o sistema deve carregar um modelo 3D configurado para o produto.
- **RF-002:** o modelo deve possuir posição inicial inferior à posição final de destaque.
- **RF-003:** o gesto de interação deve alterar progressivamente a posição do modelo.
- **RF-004:** o deslocamento deve incluir uma animação de rotação suave.
- **RF-005:** o modelo deve atingir uma posição final aproximadamente à direita do centro.
- **RF-006:** o arraste para a esquerda deve controlar a revelação do conteúdo informativo.
- **RF-007:** o painel deve suportar, no mínimo, nome, preço, aromas/essências e descrição curta.
- **RF-008:** a interação deve funcionar com ponteiro/mouse e toque.
- **RF-009:** os limites de movimento devem impedir deslocamentos excessivos.
- **RF-010:** deve existir fallback visual caso o WebGL/modelo 3D não possa ser exibido.
- **RF-011:** o modelo deve poder ser substituído sem alterar a lógica da página.
- **RF-012:** os dados do produto devem ser desacoplados do componente 3D.

## 9. Requisitos não funcionais

- **RNF-001 — Performance:** a página deve evitar carregar assets 3D pesados antes de serem necessários.
- **RNF-002 — Responsividade:** o layout deve adaptar escala, câmera e painel a diferentes larguras.
- **RNF-003 — Acessibilidade:** informações essenciais não podem depender exclusivamente do gesto 3D.
- **RNF-004 — Compatibilidade:** deve existir comportamento degradado em ambientes sem suporte adequado a WebGL.
- **RNF-005 — UX:** animações devem ser suaves e não bloquear navegação.
- **RNF-006 — Manutenibilidade:** parâmetros de animação devem ser centralizados/configuráveis.

## 10. Modelo de estado da interação

| Estado | Descrição | Transição |
|---|---|---|
| **INITIAL** | Modelo abaixo da área de destaque. | Arraste iniciado → ENTERING |
| **ENTERING** | Modelo sobe e começa a girar. | Progresso suficiente → HERO |
| **HERO** | Modelo estabilizado à direita do centro. | Arraste à esquerda → REVEALING |
| **REVEALING** | Informações entram progressivamente. | Limite atingido → DETAILS |
| **DETAILS** | Painel de produto em evidência. | Gesto inverso → HERO |

## 11. Parâmetros iniciais sugeridos

Recomendação: começar com parâmetros simples e ajustáveis em configuração, em vez de codificar valores diretamente na lógica de interação.

| Parâmetro | Valor inicial sugerido | Observação |
|---|---|---|
| Altura inicial | -20% a -35% da área visível | Ajustar conforme formato do produto. |
| Altura final | 45%–55% da área visível | Ponto visual de destaque. |
| Posição X final | +10% a +20% | Leve deslocamento para a direita. |
| Rotação principal | 1/2 a 1 volta | Evitar rotação excessiva. |
| Inclinação | Pequena, opcional | Usar apenas para dar naturalidade. |
| Revelação do painel | 0 → 100% do progresso | Associada ao gesto para a esquerda. |
| Easing | Suave, não linear | Preferir interpolação contínua. |

## 12. Direção visual

- O produto deve ser o protagonista, sem competir com textos e controles.
- Sombras e iluminação devem transmitir profundidade, sem parecer uma ferramenta CAD.
- Fundo pode ser neutro e elegante, permitindo adaptação à identidade da marca.
- O painel de informações deve parecer parte da mesma composição, não uma janela independente.
- Evitar excesso de partículas, reflexos ou efeitos que prejudiquem a percepção do perfume.

## 13. Modelo 3D e pipeline de assets

O MVP pode utilizar qualquer objeto como placeholder. Quando o perfume real estiver digitalizado, o pipeline deve validar escala, orientação, materiais, textura, peso do arquivo e comportamento em dispositivos reais.

- **Entrada:** modelo 3D fornecido pela equipe de digitalização.
- **Tratamento:** limpeza de geometria, otimização de malha e texturas quando necessário.
- **Materiais:** vidro, metal, plástico e líquido devem ser avaliados conforme o produto real.
- **Entrega:** asset pronto para carregamento web e versão fallback.
- **A definir:** formato final do arquivo e pipeline de compressão, pois dependem da stack escolhida.

## 14. Performance e carregamento

- Carregar o 3D somente quando a seção estiver próxima do viewport ou quando a interação for necessária.
- Evitar texturas gigantes; dimensionar conforme a resolução realmente percebida.
- Utilizar compressão de geometria e/ou texturas quando compatível com a stack.
- Evitar múltiplos modelos simultâneos sem necessidade.
- Monitorar tempo de carregamento, memória e estabilidade do frame rate.
- Fornecer imagem estática ou composição 2D como fallback.

## 15. Responsividade

| Dispositivo | Comportamento esperado |
|---|---|
| **Desktop** | Modelo maior, painel lateral e gesto horizontal/vertical com maior área de interação. |
| **Tablet** | Redução proporcional do modelo e painel; preservar legibilidade. |
| **Mobile** | Modelo centralizado/levemente deslocado; painel pode entrar como bloco inferior ou lateral conforme largura. |
| **Sem WebGL** | Imagem estática do produto + informações equivalentes. |

## 16. Acessibilidade e alternativas ao gesto

O gesto 3D deve enriquecer a experiência, não ser a única forma de acessar o conteúdo. O nome, preço e informações essenciais precisam estar disponíveis no HTML/estrutura acessível. Para usuários que não utilizam arraste, deve existir uma alternativa simples, como botão de “Ver detalhes” ou rolagem convencional.

## 17. Critérios de aceitação

| ID | Cenário | Critério |
|---|---|---|
| **CA-001** | Dado que a página foi carregada | Quando o usuário visualiza a seção, então o produto pode iniciar em posição inferior e a página permanece navegável. |
| **CA-002** | Dado que o modelo está no estado inicial | Quando o usuário arrasta, então o modelo sobe progressivamente e apresenta rotação suave. |
| **CA-003** | Dado que o modelo atingiu o destaque | Então sua posição final fica aproximadamente à direita do centro, sem sair da área útil. |
| **CA-004** | Dado que o usuário arrasta para a esquerda | Então o painel de informações aparece progressivamente. |
| **CA-005** | Dado que o painel está visível | Então nome, preço e atributos definidos para o produto podem ser lidos sem depender do 3D. |
| **CA-006** | Dado que o usuário utiliza toque | Então o gesto equivalente funciona sem depender de hover. |
| **CA-007** | Dado que WebGL/modelo não pode ser exibido | Então o usuário recebe um fallback funcional com conteúdo do produto. |
| **CA-008** | Dado que o usuário realiza gestos extremos | Então o modelo e o painel respeitam limites de movimento. |
| **CA-009** | Dado que outro produto é configurado | Então é possível trocar dados e asset sem alterar a arquitetura principal. |

## 18. Critérios de sucesso

- Usuários entendem intuitivamente que o produto é interativo.
- A animação chama atenção sem prejudicar a leitura.
- A transição para detalhes parece natural.
- A experiência mantém desempenho aceitável nos dispositivos-alvo.
- O mesmo componente pode ser reutilizado para diferentes produtos.

**A definir:** métricas quantitativas de sucesso, como taxa de interação, tempo na seção, cliques em detalhes e conversão, devem ser definidas após o primeiro teste do MVP.

## 19. Plano de implementação

### Fase 1 — Spike técnico

Criar uma cena 3D mínima com um objeto genérico; validar carregamento, câmera e interação.

### Fase 2 — Componente reutilizável

Separar viewer, dados do produto e controlador de gesto.

### Fase 3 — Coreografia

Implementar subida, rotação, posição final e revelação do painel.

### Fase 4 — Responsividade

Ajustar câmera, escala e composição para desktop/tablet/mobile.

### Fase 5 — Fallback

Implementar alternativa 2D e garantir acesso ao conteúdo sem 3D.

### Fase 6 — Asset real

Substituir placeholder pelo perfume digitalizado e otimizar materiais/texturas.

### Fase 7 — QA

Testar gestos, navegadores, desempenho, acessibilidade e casos extremos.

### Fase 8 — Instrumentação

Adicionar métricas de interação e observar comportamento real.

## 20. Testes necessários

- Carregamento inicial com conexão rápida, média e limitada.
- Mouse com arraste curto, longo, diagonal e inversão de direção.
- Touch com arraste curto, longo, diagonal e múltiplos gestos.
- Redimensionamento da janela durante a interação.
- Orientação portrait/landscape em dispositivos móveis.
- Ausência/falha do asset 3D.
- Modelo com diferentes proporções físicas.
- Usuário que ignora o 3D e navega diretamente pelo conteúdo.
- Respeito a preferências de redução de movimento quando aplicável.

## 21. Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| Asset 3D pesado | Alto | Otimização, compressão e carregamento sob demanda. |
| Baixo desempenho mobile | Alto | Redução de qualidade, resolução e complexidade conforme dispositivo. |
| Gesto pouco intuitivo | Médio | Indicação visual, testes com usuários e alternativa de navegação. |
| Modelo real difícil de renderizar | Médio | Preparar pipeline de materiais e fallback 2D. |
| Interação prejudica leitura | Médio | Manter conteúdo acessível independentemente do 3D. |

## 22. Exemplo de estrutura de dados

```js
product = {
  id: "produto-001",
  name: "Nome do perfume",
  price: "A definir",
  description: "Descrição curta",
  notes: ["Aroma 1", "Aroma 2"],
  essences: ["Essência 1", "Essência 2"],
  model: "asset-3d-placeholder",
  fallbackImage: "produto.webp"
}
```

Os nomes e valores acima são apenas estrutura de referência; não representam dados reais do catálogo.

## 23. Exemplo conceitual de lógica de interação

O gesto pode ser convertido em um progresso normalizado entre 0 e 1. Esse progresso controla simultaneamente posição vertical, posição horizontal, rotação e revelação do painel. O benefício é manter a coreografia previsível e fácil de ajustar.

**Conceito:**

```text
progresso = clamp(distância_do_gesto / distância_de_referência, 0, 1).
posição Y = interpolação(inicial, final, progresso).
posição X = interpolação(inicial, final, progresso).
rotação = rotaçãoInicial + rotaçãoTotal × progresso.
painel = função(revelação), acionada quando o gesto ultrapassa o ponto de destaque.
```

## 24. Recomendação de arquitetura de componentes

- **Product3DSection:** orquestra a experiência.
- **Product3DViewer:** responsável apenas pelo canvas/modelo/câmera.
- **ProductInfoPanel:** exibe informações do produto.
- **Product3DInteraction:** interpreta os gestos e produz progresso.
- **Product3DConfig:** concentra parâmetros ajustáveis.
- **ProductFallback:** experiência alternativa sem 3D.

## 25. Decisões ainda em aberto

- Tecnologia/framework atualmente utilizado pelo site.
- Biblioteca ou engine 3D escolhida para web.
- Formato final do asset 3D.
- Processo de digitalização e otimização dos perfumes.
- Identidade visual e direção de iluminação.
- Breakpoints oficiais e dispositivos prioritários.
- Métricas e ferramenta de analytics.
- Quantidade de produtos exibidos simultaneamente ou em sequência.

## 26. Recomendação final

Começar deliberadamente pequeno. O primeiro objetivo não deve ser criar o modelo de perfume perfeito, mas validar a sensação da interação. Um objeto 3D simples já permite testar a coreografia:

**entrada inferior → subida → pequenas rotações → estabilização à direita → arraste para esquerda → revelação das informações.**

Depois que essa experiência estiver agradável, o asset real pode entrar sem exigir reconstrução da lógica.

A arquitetura deve nascer como um componente reutilizável, mas o MVP deve ter apenas os comportamentos necessários para provar a experiência. Essa abordagem reduz risco, facilita testes e evita investimento prematuro em uma implementação 3D complexa.

## 27. Checklist de entrega do MVP

- [ ] Cena 3D funcional com objeto placeholder.
- [ ] Entrada visual inferior.
- [ ] Subida controlada pelo gesto.
- [ ] Rotação suave durante a entrada.
- [ ] Posição final levemente à direita.
- [ ] Revelação do painel ao arrastar para a esquerda.
- [ ] Dados essenciais do produto.
- [ ] Suporte a mouse e touch.
- [ ] Fallback sem 3D.
- [ ] Layout responsivo.
- [ ] Parâmetros de animação configuráveis.
- [ ] Critérios de aceitação testados.
- [ ] Base preparada para substituir o placeholder pelo perfume digitalizado.

**Conclusão:** este documento define uma base técnica e de experiência para um catálogo de perfumes/joias com 3D interativo. A proposta prioriza impacto visual com complexidade controlada, separação entre conteúdo e asset 3D, acessibilidade, performance e reutilização.
