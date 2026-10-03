# PROMPT EXECUTIVO — CORREÇÃO CONTROLADA DO PROJETO

Você é o agente responsável por analisar e implementar correções no projeto **Semi-Joias**.

Sua tarefa é corrigir **EXATAMENTE** os problemas descritos neste documento.

## REGRA MAIS IMPORTANTE DE TODA A TAREFA

> **NÃO MODIFIQUE NADA QUE NÃO SEJA NECESSÁRIO PARA IMPLEMENTAR OS REQUISITOS ABAIXO.**

Não faça refatorações gerais.

Não faça melhorias extras.

Não reorganize o projeto.

Não troque tecnologias.

Não troque bibliotecas.

Não atualize dependências.

Não altere o design por preferência própria.

Não altere funcionalidades que já estão funcionando.

Não corrija problemas que não tenham relação direta com esta tarefa.

Não remova código existente apenas porque você considera que existe uma maneira "melhor" de fazer.

Não faça limpeza de código fora do escopo.

Não altere banco, API, autenticação, layout ou arquitetura sem que isso seja diretamente necessário para resolver um dos problemas abaixo.

Se encontrar algum problema que não tenha relação com esta tarefa, **não corrija**. Apenas registre no relatório final como "Problema fora do escopo".

---

# 1. PRIMEIRO: INVESTIGUE O PROJETO

Antes de modificar qualquer arquivo, faça uma análise da estrutura atual.

Você deve descobrir:

- estrutura de pastas;
- frontend utilizado;
- backend/API;
- banco de dados;
- ORM, caso exista;
- sistema de autenticação;
- sistema de roteamento;
- painel administrativo;
- páginas públicas;
- componentes compartilhados;
- sistema de imagens;
- sistema de upload;
- armazenamento de configurações;
- sistema atual de produtos;
- fluxo de dados Admin → banco → usuário;
- implementação atual da navegação mobile;
- implementação atual da responsividade;
- implementação atual do botão de WhatsApp;
- implementação atual da página/área do usuário;
- rota existente de login.

Não faça suposições.

Leia o código existente e determine como cada funcionalidade realmente funciona.

---

# 2. REGRA DE DIAGNÓSTICO

Para cada problema, determine primeiro:

```text
PROBLEMA:
CAUSA:
ARQUIVOS ENVOLVIDOS:
SOLUÇÃO MÍNIMA:
RISCO:
```

Classifique suas conclusões como:

```text
CONFIRMADO
PROVÁVEL
HIPÓTESE
DESCONHECIDO
```

Não implemente uma solução baseada apenas em uma hipótese se for possível investigar o código e confirmar a causa.

---

# 3. REQUISITO 1 — QR CODE DO PIX

Atualmente não existe uma área adequada para configurar uma imagem de QR Code do Pix para que o usuário possa utilizá-la para pagamento.

Precisamos implementar isso.

## O que deve acontecer

Deve existir uma forma para o administrador configurar a **imagem do QR Code do Pix**.

Essa configuração deve ser persistente.

Depois que o administrador configurar a imagem:

```text
ADMIN
  ↓
configura QR Code
  ↓
dados persistidos
  ↓
área pública/usuário
  ↓
usuário visualiza o QR Code
```

## Antes de implementar

Verifique se o projeto já possui:

- sistema de upload;
- armazenamento de imagens;
- tabela de configurações;
- sistema de mídia;
- storage;
- estrutura de configurações administrativas;
- mecanismo utilizado pelos produtos para armazenar imagens.

Se já existir uma solução adequada, **REUTILIZE-A**.

Não crie um segundo sistema de upload desnecessariamente.

## Requisitos

O administrador deve conseguir:

- configurar o QR Code;
- visualizar a configuração;
- alterar o QR Code posteriormente;
- salvar a alteração.

O usuário deve conseguir:

- visualizar o QR Code configurado;
- visualizar a imagem corretamente em celular e computador.

Se nenhum QR Code estiver configurado:

- a página não pode quebrar;
- não deve aparecer uma imagem quebrada;
- trate a ausência de maneira segura.

## Importante

Não coloque uma imagem fixa diretamente no frontend.

O QR Code deve vir da configuração persistida.

Não coloque dados sensíveis no frontend ou em variáveis `VITE_*` se não forem destinados ao cliente.

Utilize a arquitetura existente do projeto.

---

# 4. REQUISITO 2 — BOTÃO DE NAVEGAÇÃO MOBILE

Existe um problema no botão de navegação/menu no celular.

Atualmente:

```text
usuário toca no botão
        ↓
nada acontece ou o comportamento não é o esperado
```

Você deve descobrir a causa real.

Investigue:

- estado do menu;
- eventos de clique;
- eventos de toque;
- componente responsável;
- renderização condicional;
- `z-index`;
- `position`;
- `overflow`;
- `pointer-events`;
- overlay;
- elementos sobrepostos;
- sidebar;
- header;
- viewport;
- breakpoints;
- CSS;
- JavaScript/TypeScript;
- estado global, caso exista.

Não simplesmente crie outro menu.

Corrija o mecanismo existente sempre que possível.

## Comportamento esperado

No celular:

```text
usuário toca no botão
        ↓
menu/navigation abre
        ↓
links ficam acessíveis
        ↓
usuário pode navegar
        ↓
menu pode ser fechado
```

Se a arquitetura existente já possui um componente de menu, corrija esse componente.

Não crie uma segunda implementação paralela.

---

# 5. REQUISITO 3 — RESPONSIVIDADE COMPLETA

O site precisa funcionar corretamente em diferentes tamanhos de tela.

No mínimo, valide:

### Celulares

- telas pequenas;
- telas médias;
- telas grandes.

### Tablets

- portrait;
- landscape.

### Computadores

- notebooks;
- desktops;
- monitores maiores.

A interface deve evitar:

- conteúdo cortado;
- botões inacessíveis;
- texto saindo da tela;
- cards quebrados;
- imagens deformadas;
- menus impossíveis de utilizar;
- tabelas destruindo o layout;
- elementos sobrepostos incorretamente;
- overflow horizontal desnecessário.

## IMPORTANTE

Não faça:

```css
overflow-x: hidden;
```

apenas para esconder um problema.

Descubra qual elemento está causando o overflow e corrija a causa.

Também não altere o design visual inteiro.

A responsividade deve preservar o design existente sempre que possível.

## Escopo

Corrija somente os problemas de responsividade encontrados que sejam necessários para tornar o site funcional nos diferentes dispositivos.

Não aproveite a tarefa para redesenhar a interface.

---

# 6. REQUISITO 4 — BOTÃO PARA LOGIN NA ÁREA DO USUÁRIO

Precisamos adicionar um botão na página/área de usuário.

Quando o usuário clicar:

```text
Página do usuário
        ↓
Botão de entrar/login
        ↓
rota de login existente
        ↓
Tela de login
```

## Regras

Utilize a tela de login que já existe.

Não crie:

- novo sistema de login;
- nova autenticação;
- nova página de login;
- novo mecanismo de sessão.

Primeiro encontre a rota existente.

Depois faça o botão utilizar essa rota.

O botão deve funcionar tanto em celular quanto em computador.

Não altere o sistema de autenticação existente.

---

# 7. REQUISITO 5 — ADMIN E ÁREA DO USUÁRIO DEVEM USAR OS MESMOS DADOS

Este requisito é CRÍTICO.

O administrador altera informações através da página de administração.

Por exemplo:

- nome do produto;
- preço;
- descrição;
- imagens;
- categoria;
- estoque;
- informações relacionadas ao produto;
- outras informações que já podem ser alteradas pelo Admin.

Quando o administrador alterar essas informações, a área do usuário deve mostrar os dados atualizados.

O fluxo correto deve ser:

```text
ADMIN
  ↓
altera produto
  ↓
API/backend
  ↓
banco de dados
  ↓
usuário consulta os dados
  ↓
usuário recebe dados atualizados
```

## Não pode existir

Uma versão dos produtos no Admin e outra versão diferente no frontend.

Não pode existir:

```text
Admin → Banco A

Usuário → dados hardcoded
```

ou:

```text
Admin → banco

Usuário → cópia antiga dos produtos
```

ou:

```text
Admin → API

Usuário → informações escritas diretamente no componente
```

## Investigue especificamente

Descubra:

1. Onde os produtos são armazenados.
2. Como o Admin lê os produtos.
3. Como o Admin salva alterações.
4. Qual endpoint/API é utilizado.
5. Como a página pública busca produtos.
6. Se existe cache.
7. Se existe estado local desatualizado.
8. Se existem mocks.
9. Se existem dados hardcoded.
10. Se existem duas fontes de verdade.

## Objetivo

Garantir uma única fonte de verdade para os dados.

Não crie uma arquitetura nova se o projeto já possui uma.

Corrija apenas o fluxo necessário.

---

# 8. REQUISITO 6 — BOTÃO DE WHATSAPP

Existe um botão para o usuário entrar em contato com o proprietário através do WhatsApp.

Quando o usuário clicar nesse botão, ele deve ser redirecionado corretamente para iniciar uma conversa com:

```text
14997252286
```

O número deve ser utilizado corretamente no formato necessário para o link do WhatsApp.

O comportamento esperado é:

```text
Usuário
   ↓
clica em "Mandar mensagem"
   ↓
WhatsApp
   ↓
conversa com 14997252286
```

Verifique se o botão atual já possui uma implementação.

Se possuir, corrija somente o necessário.

Não crie múltiplos botões.

Não altere outros links.

Não substitua o sistema inteiro de contato.

---

# 9. REGRA ABSOLUTA DE PRESERVAÇÃO

Além dos seis requisitos acima, **NADA DEVE SER ALTERADO**.

Isso significa:

### NÃO alterar

- identidade visual;
- cores;
- fontes;
- logos;
- textos;
- produtos;
- autenticação;
- permissões;
- banco de dados;
- APIs;
- rotas;
- componentes;
- páginas;
- funcionalidades;
- dependências;
- configurações;
- estrutura de pastas;
- arquitetura;
- infraestrutura;

a menos que uma alteração seja **diretamente necessária** para implementar um dos requisitos deste prompt.

---

# 10. MUDANÇA MÍNIMA

Sempre escolha a solução que causar menor impacto.

Entre:

```text
Solução A:
alterar 2 arquivos e corrigir diretamente o problema
```

e:

```text
Solução B:
refatorar 15 arquivos e reorganizar o sistema
```

prefira A.

Não faça alterações abrangentes apenas porque tecnicamente seriam possíveis.

---

# 11. CADA ALTERAÇÃO DEVE TER JUSTIFICATIVA

Antes de modificar qualquer arquivo, determine:

```text
Arquivo:
Motivo:
Requisito:
Por que essa alteração é necessária:
Impacto:
```

Se você não conseguir justificar a alteração com um dos requisitos desta tarefa:

> **NÃO ALTERE O ARQUIVO.**

---

# 12. NÃO CORRIJA PROBLEMAS FORA DO ESCOPO

Se durante a investigação você encontrar:

- bugs antigos;
- problemas de arquitetura;
- código duplicado;
- problemas de performance;
- problemas de segurança não relacionados;
- código desnecessário;
- oportunidades de refatoração;
- melhorias visuais;
- melhorias de UX;

não corrija.

Registre no final:

```text
PROBLEMAS ENCONTRADOS FORA DO ESCOPO

- problema X
- problema Y
- problema Z
```

Mas não modifique esses pontos.

---

# 13. VALIDAÇÃO OBRIGATÓRIA

Depois de implementar, valide cada requisito individualmente.

## TESTE 1 — PIX

Verifique:

- Admin consegue configurar QR Code;
- configuração persiste;
- reload mantém configuração;
- usuário consegue visualizar;
- imagem não quebra;
- funciona em celular;
- funciona em computador.

## TESTE 2 — MENU MOBILE

Verifique:

- botão responde ao toque;
- menu abre;
- menu fecha;
- links funcionam;
- não existe overlay bloqueando;
- não existe problema de z-index;
- funciona em diferentes tamanhos de celular.

## TESTE 3 — RESPONSIVIDADE

Teste diferentes larguras.

Procure:

- overflow horizontal;
- elementos cortados;
- botões inacessíveis;
- textos quebrados;
- imagens quebradas;
- menus quebrados.

## TESTE 4 — LOGIN

Verifique:

```text
Página do usuário
→ botão
→ login existente
```

## TESTE 5 — ADMIN → USUÁRIO

Faça uma alteração real em um produto pelo Admin.

Por exemplo:

```text
Nome:
Produto A
→
Produto B
```

Depois consulte a página do usuário e confirme que:

```text
Produto B
```

é exibido.

Faça o mesmo, se possível, com outras propriedades existentes.

## TESTE 6 — WHATSAPP

Clique no botão.

Confirme que o destino utiliza:

```text
14997252286
```

---

# 14. TESTES TÉCNICOS

Depois da implementação, execute os comandos existentes apropriados, como:

- typecheck;
- lint;
- testes;
- build;
- testes de integração;
- testes existentes do projeto.

Não invente comandos se eles não existirem.

Primeiro descubra quais scripts estão definidos no projeto.

Se algum teste já falhava antes das alterações, diferencie:

```text
falha pré-existente
```

de:

```text
falha causada pela alteração
```

Não esconda erros.

---

# 15. NÃO FAÇA COMMIT AUTOMATICAMENTE

Não faça commit, push ou publicação do projeto a menos que isso seja solicitado explicitamente.

Primeiro entregue o resultado da implementação e o relatório.

---

# 16. RELATÓRIO FINAL

Ao terminar, responda exatamente com esta estrutura:

## STATUS

Informe se os requisitos foram implementados.

## REQUISITOS IMPLEMENTADOS

### 1. QR Code Pix
Explique o que foi alterado.

### 2. Navegação mobile
Explique a causa encontrada e a correção.

### 3. Responsividade
Explique quais problemas diretamente relacionados foram corrigidos.

### 4. Botão de login
Explique a rota utilizada.

### 5. Sincronização Admin → usuário
Explique como os dados agora fluem.

### 6. WhatsApp
Confirme o número utilizado.

## ARQUIVOS ALTERADOS

Para cada arquivo:

```text
arquivo:
motivo:
requisito relacionado:
```

## TESTES EXECUTADOS

Liste:

```text
comando:
resultado:
```

## PROBLEMAS FORA DO ESCOPO

Liste problemas encontrados que deliberadamente não foram modificados.

## RISCOS

Informe qualquer risco restante ou comportamento que não pôde ser completamente validado.

---

# REGRA FINAL E INEGOCIÁVEL

Leia esta parte novamente antes de terminar:

> **Você não recebeu autorização para melhorar o projeto em geral.**
>
> **Você recebeu autorização para corrigir somente os problemas especificados neste prompt.**
>
> **Qualquer alteração que não seja necessária para esses requisitos é proibida.**
>
> Preserve o código existente.
>
> Preserve as funcionalidades existentes.
>
> Preserve a arquitetura existente.
>
> Preserve o design existente.
>
> Preserve APIs e contratos existentes sempre que possível.
>
> Faça mudanças pequenas, isoladas e justificáveis.
>
> Não refatore por preferência.
>
> Não modernize por iniciativa própria.
>
> Não altere nada "aproveitando a oportunidade".
>
> Se algo não estiver relacionado diretamente aos requisitos, deixe como está.

O objetivo final é:

**CORRIGIR OS 6 PROBLEMAS SOLICITADOS E NÃO ALTERAR MAIS NADA.**