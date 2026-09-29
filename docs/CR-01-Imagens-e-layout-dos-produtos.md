# CR 01 — AJUSTE DAS IMAGENS E LAYOUT DOS PRODUTOS NA HOME

**Projeto:** Catálogo Digital — Joias, Semijoias e Perfumes
**Tipo:** Change Request (CR)
**Escopo:** Layout / Imagens / Grid de Produtos / Responsividade
**Prioridade:** Alta

---

## 1. OBJETIVO

Ajustar exclusivamente a apresentação dos produtos na **página inicial (Home)** do catálogo.

Atualmente, as imagens dos produtos estão muito grandes e ocupam espaço excessivo na tela.

O objetivo é criar uma apresentação mais compacta, organizada e elegante, colocando os produtos **lado a lado em 2 colunas**.

---

## 2. SITUAÇÃO ATUAL

Atualmente os produtos estão sendo apresentados de maneira muito grande na Home.

O problema principal é que:

* As imagens ocupam muito espaço vertical.
* Poucos produtos ficam visíveis ao mesmo tempo.
* O espaço horizontal da tela não está sendo aproveitado adequadamente.
* Os produtos não possuem a proporção visual desejada para um catálogo de joias, semijoias e perfumes.

---

## 3. ALTERAÇÃO SOLICITADA

Alterar somente a seção de produtos da **Home**.

O novo layout deverá apresentar **2 produtos por linha** em telas maiores.

### Estrutura desejada:

```text
┌──────────────────┐    ┌──────────────────┐
│                  │    │                  │
│    PRODUTO 01    │    │    PRODUTO 02    │
│                  │    │                  │
└──────────────────┘    └──────────────────┘

┌──────────────────┐    ┌──────────────────┐
│                  │    │                  │
│    PRODUTO 03    │    │    PRODUTO 04    │
│                  │    │                  │
└──────────────────┘    └──────────────────┘
```

Os produtos devem ficar claramente **lado a lado**, e não um abaixo do outro em tamanho grande.

---

## 4. REDUÇÃO DAS IMAGENS

Reduzir o tamanho visual das imagens dos produtos.

As imagens devem:

* Ficar menores.
* Manter boa resolução.
* Manter a proporção original.
* Não sofrer distorção.
* Não ficar esticadas.
* Não ser cortadas de maneira inadequada.
* Ter tamanho visual consistente entre os produtos.
* Utilizar melhor o espaço disponível.

A redução deve ser feita de forma proporcional e elegante.

**Importante:** não reduzir a qualidade real dos arquivos de imagem. O objetivo é reduzir o **tamanho visual/renderizado**, e não degradar os arquivos.

---

## 5. GRID DE PRODUTOS

Implementar o layout utilizando um grid responsivo.

### Desktop

Utilizar:

**2 colunas**

```text
Produto 01 | Produto 02
Produto 03 | Produto 04
Produto 05 | Produto 06
```

As duas colunas devem possuir largura equilibrada.

---

## 6. ESPAÇAMENTO

Adicionar um espaçamento visual adequado entre os produtos.

Deve existir:

* Espaçamento horizontal entre as colunas.
* Espaçamento vertical entre as linhas.
* Margem adequada nas laterais.
* Espaçamento consistente dentro dos cards.

Evitar:

* Produtos encostados.
* Imagens coladas umas nas outras.
* Espaços excessivamente grandes.
* Cards desalinhados.

---

## 7. CARDS

Preservar os cards existentes sempre que possível.

Não remover informações existentes.

Cada produto deve continuar apresentando todas as informações e funcionalidades atuais, incluindo, quando existentes:

* Imagem.
* Nome.
* Categoria.
* Preço.
* Botões.
* Favoritos.
* Carrinho.
* Links.
* Badges.
* Outras informações existentes.

A alteração deve ser principalmente no **tamanho e organização visual**.

---

## 8. RESPONSIVIDADE

O layout deve ser responsivo.

### Desktop

```text
2 colunas
```

### Tablet

Manter 2 colunas caso exista espaço suficiente.

### Celular

Se duas colunas deixarem os produtos pequenos demais, utilizar:

```text
1 coluna
```

Exemplo:

```text
Produto 01

Produto 02

Produto 03

Produto 04
```

O objetivo é garantir boa experiência em qualquer tamanho de tela.

---

## 9. PRESERVAR A IDENTIDADE VISUAL

Não alterar a identidade visual existente.

Preservar:

* Cores.
* Tipografia.
* Logo.
* Header.
* Footer.
* Botões.
* Ícones.
* Estilo dos cards.
* Navegação.
* Animações já existentes.
* Estrutura geral do catálogo.

**Não criar um novo design.**

Apenas corrigir a disposição e o tamanho dos produtos.

---

## 10. LIMITAÇÃO DE ESCOPO

Este CR é exclusivamente para o **layout e tamanho das imagens/produtos da Home**.

Não alterar neste CR:

* Animação 3D.
* Modelo 3D.
* WebGL.
* Three.js.
* Rotas.
* Categorias.
* Página de detalhes do produto.
* Banco de dados.
* Informações dos produtos.
* Funcionalidades do catálogo.

A animação 3D será tratada separadamente em outro CR.

---

## 11. CRITÉRIOS DE ACEITE

O CR será considerado concluído quando:

* [ ] Os produtos da Home estiverem em 2 colunas no desktop.
* [ ] As imagens estiverem visualmente menores.
* [ ] Os produtos estiverem lado a lado.
* [ ] As imagens mantiverem suas proporções.
* [ ] As imagens não estiverem deformadas.
* [ ] Os cards estiverem alinhados.
* [ ] O espaçamento entre os produtos estiver adequado.
* [ ] O layout estiver visualmente equilibrado.
* [ ] O catálogo continuar responsivo.
* [ ] O mobile puder utilizar 1 coluna quando necessário.
* [ ] Nenhuma informação dos produtos tiver sido removida.
* [ ] Nenhuma funcionalidade existente tiver sido quebrada.
* [ ] A identidade visual tiver sido preservada.
* [ ] A animação 3D não tiver sido modificada neste CR.

---

## 12. INSTRUÇÃO FINAL

Antes de implementar, analise o componente atual responsável pela listagem dos produtos na Home.

Faça somente as alterações necessárias para:

**REDUZIR AS IMAGENS + COLOCAR OS PRODUTOS EM 2 COLUNAS + MELHORAR O ESPAÇAMENTO.**

Não refaça o projeto.

Não altere outras páginas.

Não altere a animação 3D.

Não modifique funcionalidades existentes.

O resultado deve parecer um catálogo premium de joias, semijoias e perfumes, com produtos menores, organizados e visualmente equilibrados.
