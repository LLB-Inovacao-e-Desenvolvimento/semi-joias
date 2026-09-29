 CR — Redimensionamento e Organização da Seção de Produtos Mais Vendidos

## 1. Identificação

**Tipo:** Change Request (CR)
**Área:** Catálogo Virtual — Frontend / Interface de Produtos
**Componente:** Seção "Produtos Mais Vendidos"
**Prioridade:** A definir
**Status:** A implementar

---

## 2. Objetivo

Ajustar a apresentação visual da seção de **Produtos Mais Vendidos** do catálogo virtual para que os produtos sejam exibidos em uma **grade de 2 colunas por 2 linhas**, reduzindo proporcionalmente o tamanho individual dos cards e aproveitando melhor o espaço horizontal disponível.

A seção deverá apresentar os produtos de maneira uniforme, mantendo todos os cards com **mesmas dimensões, alinhamento e espaçamento**, com aproximadamente **30px de margem lateral em relação às bordas da tela/container**, respeitando o sistema de layout já utilizado pelo projeto.

O objetivo é tornar a seção visualmente mais compacta, organizada e equilibrada, sem alterar desnecessariamente outras áreas do catálogo.

---

## 3. Contexto

O catálogo virtual possui uma seção destinada à apresentação dos **produtos mais vendidos**.

Atualmente, essa seção precisa ser ajustada para que os produtos ocupem menos espaço individualmente e sejam organizados em uma grade com duas colunas.

A nova disposição esperada é:

```text
┌──────────────────────────────────────────────┐
│                 ~ 30px                       │
│                                              │
│   ┌──────────────┐    ┌──────────────┐      │
│   │   Produto 1  │    │   Produto 2  │      │
│   │              │    │              │      │
│   └──────────────┘    └──────────────┘      │
│                                              │
│   ┌──────────────┐    ┌──────────────┐      │
│   │   Produto 3  │    │   Produto 4  │      │
│   │              │    │              │      │
│   └──────────────┘    └──────────────┘      │
│                                              │
│                 ~ 30px                       │
└──────────────────────────────────────────────┘
```

A quantidade exata de produtos exibidos deve continuar respeitando a lógica já existente no projeto. A alteração solicitada neste CR está principalmente relacionada à **organização, dimensões e distribuição visual dos cards**.

---

# 4. Análise obrigatória antes da implementação

Antes de modificar qualquer arquivo, a IA responsável pela implementação **DEVE analisar o projeto existente como um todo**.

Não iniciar a implementação imediatamente.

## 4.1 Inspeção do projeto

Primeiramente:

1. Identificar a estrutura de diretórios do projeto.
2. Identificar a stack e framework utilizados.
3. Identificar o ponto de entrada da aplicação.
4. Localizar a página onde a seção "Produtos Mais Vendidos" é renderizada.
5. Localizar o componente responsável pela seção.
6. Localizar o componente/card responsável pela representação individual dos produtos.
7. Identificar os arquivos de estilos relacionados.
8. Verificar se o projeto utiliza:

   * CSS;
   * SCSS/SASS;
   * CSS Modules;
   * Tailwind;
   * styled-components;
   * Emotion;
   * outro sistema de estilização.
9. Identificar componentes reutilizados pela seção.
10. Identificar possíveis configurações de responsividade.
11. Identificar tokens, variáveis ou constantes de espaçamento existentes.
12. Identificar o sistema de grid/container utilizado pelo projeto.

## 4.2 Mapeamento dos arquivos impactados

Após a análise, listar explicitamente:

### Arquivos que serão modificados

Para cada arquivo:

* caminho completo;
* responsabilidade;
* motivo da alteração;
* impacto esperado.

### Arquivos que não devem ser modificados

Identificar arquivos relacionados ao catálogo que **não precisam de alteração**, evitando mudanças desnecessárias.

### Arquivos potencialmente impactados

Caso exista alguma dependência indireta, documentar antes da implementação.

**Regra:** não criar novos arquivos se a estrutura atual do projeto já possuir arquivos adequados para realizar a alteração.

---

# 5. Requisitos Funcionais

## RF-001 — Grade de duas colunas

A seção "Produtos Mais Vendidos" deverá utilizar uma estrutura visual capaz de apresentar **2 produtos por linha**.

Exemplo:

```text
Produto 1 | Produto 2
Produto 3 | Produto 4
```

A implementação deve utilizar o sistema de layout já adotado pelo projeto sempre que possível.

---

## RF-002 — Distribuição uniforme

Os produtos deverão possuir distribuição horizontal equilibrada.

Os dois cards de cada linha devem:

* possuir a mesma largura;
* permanecer alinhados;
* possuir espaçamento consistente;
* ocupar de maneira equilibrada o espaço disponível.

Não deve existir um card significativamente maior ou menor que o outro sem justificativa funcional.

---

## RF-003 — Cards com dimensões equivalentes

Todos os cards exibidos dentro da seção deverão manter dimensões visuais equivalentes.

A implementação deve evitar situações como:

```text
┌──────────────┐    ┌────────────────────────┐
│   Produto    │    │       Produto          │
└──────────────┘    └────────────────────────┘
```

O resultado esperado é:

```text
┌──────────────┐    ┌──────────────┐
│   Produto    │    │   Produto    │
└──────────────┘    └──────────────┘
```

As dimensões devem ser determinadas de maneira compatível com o container existente, evitando valores fixos desnecessários que prejudiquem a responsividade.

---

## RF-004 — Margem lateral aproximada de 30px

A seção deverá manter aproximadamente **30px de espaço lateral** entre o conteúdo da grade e os limites visuais da área disponível.

Preferencialmente, reutilizar variáveis/tokens de espaçamento existentes no projeto.

Caso não exista um padrão equivalente, utilizar aproximadamente:

```css
padding-inline: 30px;
```

ou solução equivalente compatível com a arquitetura existente.

**Importante:** não aplicar `30px` cegamente se o projeto possuir um container global que já forneça esse espaçamento.

---

## RF-005 — Espaçamento entre cards

Deverá existir espaçamento visual consistente:

* entre as duas colunas;
* entre as linhas;
* entre os cards e os limites do container.

O espaçamento deverá respeitar o padrão visual já existente no catálogo.

**Recomendação:** reutilizar tokens ou valores de `gap` já utilizados pelo projeto antes de criar novos valores.

---

## RF-006 — Preservação do conteúdo

A alteração deverá modificar principalmente a **apresentação/layout**.

Não alterar sem necessidade:

* nome dos produtos;
* preços;
* imagens;
* descrições;
* links;
* botões;
* funcionalidades;
* dados;
* regras de negócio;
* origem dos produtos;
* lógica de seleção dos produtos mais vendidos.

---

## RF-007 — Preservação da identidade visual

Os cards devem continuar utilizando os padrões visuais existentes.

Não realizar redesign da seção.

Preservar, salvo necessidade diretamente relacionada ao novo tamanho:

* tipografia;
* cores;
* bordas;
* sombras;
* ícones;
* imagens;
* botões;
* hierarquia visual;
* identidade visual;
* estados de interação.

---

# 6. Responsividade

A alteração deverá ser implementada considerando o comportamento responsivo existente.

## Desktop

Em larguras onde o projeto atualmente comporta a seção completa:

```text
┌──────────────┐  ┌──────────────┐
│   Produto    │  │   Produto    │
└──────────────┘  └──────────────┘
```

Deve haver **2 colunas**.

## Mobile

Não forçar obrigatoriamente duas colunas em telas muito pequenas caso isso prejudique a experiência.

Antes de alterar o comportamento mobile, analisar como o projeto atualmente trata grids e cards responsivos.

**Assunção:** caso já exista um breakpoint ou padrão responsivo para componentes semelhantes, reutilizá-lo.

---

# 7. Regras de Implementação

A IA responsável deverá seguir as seguintes regras:

1. **Analisar antes de modificar.**
2. Não assumir nomes de arquivos.
3. Não criar componentes duplicados.
4. Não duplicar estilos existentes.
5. Não substituir a arquitetura atual sem necessidade.
6. Reutilizar componentes existentes.
7. Reutilizar tokens de design existentes.
8. Reutilizar breakpoints existentes.
9. Reutilizar containers existentes.
10. Modificar somente os arquivos necessários.
11. Não alterar regras de negócio.
12. Não alterar dados dos produtos.
13. Não remover funcionalidades existentes.
14. Não fazer refatorações não relacionadas ao CR.
15. Não realizar redesign da página.
16. Manter compatibilidade com o restante do catálogo.

---

# 8. Abordagem técnica esperada

A solução deverá preferencialmente utilizar o mecanismo de layout já empregado pelo projeto.

Caso seja utilizado CSS Grid, o comportamento esperado é conceitualmente equivalente a:

```css
grid-template-columns: repeat(2, minmax(0, 1fr));
```

com espaçamento adequado entre os elementos.

Caso o projeto utilize Flexbox, componentes próprios de grid ou outro sistema, utilizar a abordagem correspondente.

**Importante:** o trecho acima é uma referência comportamental, não uma exigência de implementação.

A IA deve escolher a solução tecnicamente mais coerente com a arquitetura encontrada durante a análise.

---

# 9. Fluxo de Implementação

## Etapa 1 — Análise

Inspecionar todo o projeto e localizar:

* página;
* seção;
* componente;
* card;
* estilos;
* container;
* sistema de responsividade;
* tokens de espaçamento.

## Etapa 2 — Planejamento

Antes de editar:

1. listar os arquivos que serão alterados;
2. explicar brevemente o motivo de cada alteração;
3. identificar possíveis impactos;
4. confirmar que não existe uma solução já implementada que possa ser reutilizada.

## Etapa 3 — Implementação

Aplicar somente as mudanças necessárias para:

* reduzir os cards;
* criar duas colunas;
* manter dimensões equivalentes;
* adicionar aproximadamente 30px de margem lateral;
* manter espaçamentos consistentes;
* preservar a responsividade.

## Etapa 4 — Validação

Após a implementação:

1. verificar visualmente a seção;
2. verificar o alinhamento dos cards;
3. verificar a largura dos cards;
4. verificar o espaçamento;
5. verificar a margem lateral;
6. verificar o comportamento responsivo;
7. verificar se nenhum conteúdo foi perdido;
8. verificar se nenhuma funcionalidade existente foi quebrada.

---

# 10. Critérios de Aceitação

## CA-001 — Duas colunas

**Dado que** o usuário acessa a seção "Produtos Mais Vendidos" em uma viewport compatível com duas colunas,
**Quando** a seção for renderizada,
**Então** os produtos deverão ser distribuídos em duas colunas.

---

## CA-002 — Dimensões uniformes

**Dado que** existem múltiplos produtos na seção,
**Quando** os cards forem renderizados,
**Então** todos deverão possuir dimensões horizontais equivalentes dentro da mesma grade.

---

## CA-003 — Margem lateral

**Dado que** a seção está sendo exibida,
**Quando** o usuário visualizar a grade,
**Então** deverá existir aproximadamente 30px de espaço lateral entre os cards e os limites definidos pelo layout da seção, respeitando o container global existente.

---

## CA-004 — Espaçamento

**Dado que** existem duas colunas e múltiplas linhas,
**Quando** os produtos forem exibidos,
**Então** o espaçamento horizontal e vertical deverá ser consistente.

---

## CA-005 — Conteúdo preservado

**Dado que** os produtos já possuem informações cadastradas,
**Quando** o novo layout for aplicado,
**Então** essas informações deverão permanecer disponíveis e funcionando normalmente.

---

## CA-006 — Funcionalidades preservadas

**Dado que** os cards possuem ações ou links,
**Quando** o novo layout for aplicado,
**Então** essas interações deverão continuar funcionando sem alteração comportamental.

---

## CA-007 — Responsividade

**Dado que** o usuário acessa o catálogo em diferentes tamanhos de viewport,
**Quando** a seção for renderizada,
**Então** ela deverá respeitar os padrões responsivos já estabelecidos no projeto e não produzir overflow horizontal ou quebra visual indevida.

---

## CA-008 — Escopo controlado

**Dado que** a alteração possui objetivo exclusivamente visual/layout,
**Quando** a implementação for concluída,
**Então** não deverão existir alterações não relacionadas em regras de negócio, dados ou funcionalidades.

---

# 11. Validação Técnica

Após finalizar a implementação, verificar:

* [ ] Projeto analisado antes das alterações.
* [ ] Arquivos impactados identificados.
* [ ] Somente arquivos necessários modificados.
* [ ] Seção localizada corretamente.
* [ ] Grid de duas colunas implementado.
* [ ] Cards possuem largura equivalente.
* [ ] Cards possuem altura visual consistente quando aplicável.
* [ ] Margem lateral de aproximadamente 30px respeitada.
* [ ] Espaçamento entre colunas consistente.
* [ ] Espaçamento entre linhas consistente.
* [ ] Responsividade preservada.
* [ ] Conteúdo dos produtos preservado.
* [ ] Imagens preservadas.
* [ ] Links e ações preservados.
* [ ] Nenhuma regra de negócio alterada.
* [ ] Nenhum componente duplicado criado sem necessidade.
* [ ] Nenhum redesign não solicitado realizado.
* [ ] Sem overflow horizontal indevido.
* [ ] Sem regressões visuais evidentes.

---

# 12. Relatório obrigatório após a implementação

Ao finalizar, apresentar um resumo contendo:

### Arquivos analisados

Listar os principais arquivos relevantes encontrados durante a inspeção.

### Arquivos modificados

Para cada arquivo:

* caminho;
* alteração realizada;
* motivo.

### Arquivos não modificados

Informar componentes ou arquivos analisados que não precisaram ser alterados.

### Resultado

Descrever objetivamente o comportamento final da seção.

### Validação

Informar quais critérios de aceitação foram verificados.

### Problemas encontrados

Caso algum problema, limitação ou comportamento inesperado seja identificado, informar explicitamente.

Não ocultar falhas ou assumir que a implementação está correta sem validação.

---

# 13. Fora do Escopo

Este CR **não contempla**:

* redesign completo do catálogo;
* alteração da identidade visual;
* alteração dos produtos mais vendidos;
* alteração da lógica de ranking;
* alteração de preços;
* alteração de banco de dados;
* alteração de API;
* criação de novos produtos;
* alteração de imagens;
* criação de novos filtros;
* criação de novas funcionalidades;
* alteração de outras seções sem relação direta com o layout solicitado;
* refatoração geral do projeto.

---

# 14. Assunções

**Assunção:** os aproximadamente 30px devem ser tratados como referência visual, respeitando o sistema de containers e espaçamentos já existente.

**Assunção:** a quantidade de produtos exibidos atualmente deve permanecer inalterada.

**Assunção:** o comportamento mobile deve seguir o padrão responsivo existente no projeto, podendo utilizar uma única coluna caso duas colunas não sejam adequadas à largura disponível.

---

# 15. A Definir

* Valor exato do `gap` entre os cards, caso não exista um padrão no projeto.
* Breakpoint exato para alteração do número de colunas, caso ainda não exista um padrão estabelecido.
* Prioridade da mudança, caso o projeto possua sistema formal de priorização.

Esses pontos devem ser definidos a partir da análise do projeto sempre que possível, sem inventar valores ou padrões inexistentes.

---

# 16. Resultado Esperado

Ao final da implementação, a seção **Produtos Mais Vendidos** deverá apresentar uma composição mais compacta e organizada, com os produtos distribuídos em **duas colunas**, mantendo cards visualmente equivalentes e aproximadamente **30px de margem lateral**, sem comprometer responsividade, identidade visual ou funcionalidades existentes.

A implementação deve ser uma **alteração cirúrgica no projeto existente**, preservando tudo que já funciona e modificando somente o necessário para alcançar o layout solicitado