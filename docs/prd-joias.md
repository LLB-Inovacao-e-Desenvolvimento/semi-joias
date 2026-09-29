# PRD — Catálogo Premium de Joias, Semi Joias e Perfumes

## 1. Papel da IA

Atue como **Senior Full Stack Developer, Software Architect, UI/UX Designer e especialista em experiências digitais premium**.

Sua responsabilidade é analisar, planejar, implementar, testar e finalizar um catálogo/site profissional para uma loja de:

- Joias
- Semi joias
- Perfumes
- Acessórios relacionados
- Kits e presentes

O resultado deve parecer um produto comercial real, profissional e pronto para apresentação a clientes.

A experiência deve transmitir:

- Luxo
- Elegância
- Sofisticação
- Exclusividade
- Confiança
- Modernidade
- Qualidade
- Desejo de compra

Não entregue uma interface genérica, simples ou com aparência de projeto escolar.

---

# 2. Objetivo principal

Criar um catálogo digital premium onde o cliente consiga:

1. Conhecer a loja.
2. Navegar pelas categorias.
3. Visualizar produtos.
4. Pesquisar produtos.
5. Filtrar produtos.
6. Ordenar produtos.
7. Abrir uma página detalhada de cada produto.
8. Visualizar várias fotos do produto.
9. Ver preço.
10. Ver descrição.
11. Ver características.
12. Ver disponibilidade.
13. Adicionar produtos a uma sacola/carrinho.
14. Montar um pedido.
15. Enviar o pedido pelo WhatsApp.
16. Compartilhar produtos.
17. Favoritar produtos.
18. Criar uma conta, caso seja implementado sistema de usuários.
19. Consultar pedidos.
20. Entrar em contato com a loja.

O site deve funcionar muito bem em:

- Computador
- Notebook
- Tablet
- Celular

A versão mobile não deve ser apenas uma versão reduzida do desktop. Ela deve possuir uma experiência própria e bem planejada.

---

# 3. Regra fundamental: não inventar dados

Não invente:

- Nome da loja
- Logo
- Telefone
- WhatsApp
- Instagram
- Endereço
- Preços reais
- Produtos reais
- Informações de pagamento
- Políticas da loja

Quando uma informação não for fornecida, utilize placeholders claramente identificados, como:

`[NOME DA LOJA]`

`[WHATSAPP DA LOJA]`

`[INSTAGRAM DA LOJA]`

`[ENDEREÇO]`

`[EMAIL]`

`[PREÇO]`

A arquitetura deve permitir substituir essas informações facilmente depois.

---

# 4. Direção visual

O design deve seguir uma estética:

## Luxury / Premium / Fashion

Use como referência visual conceitos de:

- Joalherias premium
- Boutiques de luxo
- Marcas de perfumes
- Catálogos de moda
- E-commerces de alto padrão

## Paleta principal

Utilizar principalmente:

- Preto
- Branco
- Off-white
- Dourado
- Tons neutros

Sugestão:

- Preto: `#0D0D0D`
- Dourado: `#D4AF37`
- Branco: `#FFFFFF`
- Off-white: `#F5F1E8`
- Cinza: `#777777`

O dourado deve ser utilizado como detalhe de luxo e não em excesso.

---

# 5. Tipografia

Utilizar uma combinação elegante.

### Títulos

Preferencialmente:

- Playfair Display
- Cinzel
- Cormorant Garamond

### Textos

Preferencialmente:

- Inter
- Montserrat
- Lato

A combinação deve transmitir:

**Elegância + Modernidade**

Não utilizar fontes exageradamente decorativas que prejudiquem a leitura.

---

# 6. Header / Navbar

Criar um header premium.

## Desktop

- Logo da loja
- Início
- Joias
- Semi Joias
- Perfumes
- Novidades
- Ofertas
- Sobre nós
- Contato
- Pesquisa
- Favoritos
- Carrinho

## Mobile

- Logo
- Pesquisa
- Favoritos
- Carrinho
- Menu hamburger

O header pode possuir:

- Sticky
- Blur
- Transparência
- Glassmorphism
- Mudança de aparência ao rolar

Ao fazer scroll:

- Header pode diminuir levemente.
- Fundo pode ficar mais sólido.
- Logo pode reduzir.
- Menu deve continuar acessível.

---

# 7. Hero Section

Criar uma primeira seção extremamente impactante.

Ela deve apresentar:

- Imagem premium de joias/perfume
- Nome da loja
- Slogan
- Pequena descrição
- CTA principal
- CTA secundário

Exemplo:

> "Elegância que acompanha você."

Botões:

- Explorar coleção
- Ver novidades

## Animações

Utilizar:

- Fade in
- Slide up
- Parallax
- Zoom extremamente suave
- Movimento de partículas
- Brilho sutil no dourado

As animações devem ser elegantes e nunca exageradas.

---

# 8. Animações 3D

Adicionar elementos 3D somente quando realmente agregarem valor.

Possibilidades:

- Anel 3D girando lentamente
- Frasco de perfume 3D
- Colar em rotação
- Partículas douradas
- Reflexos metálicos
- Objetos flutuando suavemente
- Efeito de profundidade no hero
- Cards com efeito 3D no hover

Tecnologias possíveis:

- Three.js
- React Three Fiber
- Drei

## Regra de performance

Performance é prioridade.

Não adicionar 3D apenas para enfeitar.

Em dispositivos fracos ou celulares:

- Reduzir efeitos 3D.
- Desativar efeitos pesados quando necessário.
- Utilizar fallback visual.

---

# 9. Categorias

Criar uma seção visual para categorias.

## Joias

- Anéis
- Alianças
- Brincos
- Colares
- Pulseiras
- Pingentes

## Semi Joias

- Anéis
- Brincos
- Colares
- Pulseiras
- Conjuntos

## Perfumes

- Femininos
- Masculinos
- Unissex
- Kits
- Perfumes importados
- Perfumes nacionais

Cada categoria deve possuir:

- Imagem
- Nome
- Pequena descrição
- Quantidade de produtos
- Hover elegante

---

# 10. Cards de produtos

Cada card deve apresentar:

- Foto
- Nome
- Categoria
- Preço
- Preço anterior, quando existir
- Desconto
- Badge
- Favoritar
- Adicionar ao carrinho
- Visualização rápida

Badges possíveis:

- NOVO
- MAIS VENDIDO
- EXCLUSIVO
- OFERTA
- ÚLTIMAS UNIDADES

## Hover

Ao passar o mouse:

- Trocar imagem, se houver segunda imagem.
- Elevar levemente o card.
- Exibir sombra.
- Destacar detalhes dourados.
- Mostrar botões suavemente.

Não exagerar nos efeitos.

---

# 11. Página de catálogo

Criar página completa de catálogo.

## Pesquisa

Pesquisar por:

- Nome
- Categoria
- Marca
- Código
- Características

## Filtros

Por:

- Categoria
- Subcategoria
- Preço
- Marca
- Material
- Cor
- Tamanho
- Disponibilidade
- Promoção

## Ordenação

- Mais recentes
- Mais vendidos
- Menor preço
- Maior preço
- Nome A-Z
- Nome Z-A

## Layout

Desktop:

- Filtros lateralmente
- Produtos em grid

Mobile:

- Botão "Filtros"
- Botão "Ordenar"
- Filtros em drawer/modal

---

# 12. Página do produto

Criar uma página extremamente detalhada.

## Lado esquerdo

- Galeria de imagens
- Zoom
- Imagem principal
- Miniaturas
- Navegação

## Lado direito

- Nome
- Categoria
- Avaliação
- Preço
- Preço promocional
- Parcelamento, se configurado
- Disponibilidade
- Código do produto
- Descrição
- Características
- Quantidade
- Botão adicionar ao carrinho
- Botão comprar/enviar pedido
- Favoritar
- Compartilhar

---

# 13. Galeria de produtos

A imagem deve permitir:

- Ampliar
- Zoom
- Trocar pelas miniaturas
- Abrir em tela cheia
- Navegar com setas
- Navegar por swipe no celular

Adicionar transições suaves.

---

# 14. Informações específicas por categoria

## Semi joias

Mostrar, quando disponível:

- Material
- Banho
- Pedras
- Cor
- Medidas
- Garantia
- Cuidados

## Joias

Mostrar, quando disponível:

- Material
- Ouro/prata
- Quilates
- Pedras preciosas
- Peso
- Medidas
- Certificação

## Perfumes

Mostrar, quando disponível:

- Marca
- Volume
- Tipo
- Família olfativa
- Notas de saída
- Notas de coração
- Notas de fundo
- Concentração
- Gênero, quando aplicável

Nunca inventar informações.

---

# 15. Carrinho / Sacola

Criar carrinho completo.

O cliente deve conseguir:

- Adicionar produto
- Remover produto
- Aumentar quantidade
- Diminuir quantidade
- Ver subtotal
- Ver desconto
- Ver total
- Continuar comprando
- Finalizar pedido

O carrinho deve funcionar perfeitamente em desktop e mobile.

Pode utilizar:

- Drawer lateral
- Modal
- Página própria

---

# 16. Finalização pelo WhatsApp

Criar opção:

## "Finalizar pelo WhatsApp"

O sistema deve montar automaticamente uma mensagem contendo:

- Nome do cliente
- Produtos
- Quantidades
- Preços
- Total
- Código dos produtos

Exemplo:

```text
Olá! Gostaria de fazer um pedido:

Produto: [produto]
Quantidade: 2
Preço: R$ [preço]

Total: R$ [total]
```

O número do WhatsApp deve ser configurável.

---

# 17. Favoritos

Permitir que o cliente favorite produtos.

Com autenticação:

- Salvar no banco de dados.

Sem autenticação:

- Utilizar localStorage.

Criar página:

**Meus favoritos**

---

# 18. Busca inteligente

Criar busca com:

- Autocomplete
- Sugestões
- Produtos recentes
- Categorias
- Produtos correspondentes

Exemplo:

Usuário digita:

`anel`

Sistema pode mostrar:

- Anéis
- Anel solitário
- Anel dourado
- Anel com zircônia

---

# 19. Seções de destaque

Criar:

- Mais vendidos
- Novidades
- Ofertas
- Coleção especial
- Presentes
- Escolha da semana

Cada seção pode possuir pequenas variações visuais, mantendo a identidade da marca.

---

# 20. Promoções

Criar suporte para:

- Desconto percentual
- Preço antigo
- Preço novo
- Cupom
- Kit promocional

Mostrar badges de desconto.

---

# 21. Kits e combos

Criar suporte para:

- Kit colar + brinco
- Kit perfume + hidratante
- Kit presente
- Kit masculino
- Kit feminino
- Combos personalizados

Mostrar:

- Produtos inclusos
- Preço individual
- Preço do kit
- Economia

---

# 22. Sobre a loja

Criar uma seção elegante contendo placeholders para:

- História
- Missão
- Valores
- Qualidade
- Atendimento
- Diferenciais

Adicionar imagem da loja ou da marca quando disponível.

---

# 23. Benefícios

Criar seção com ícones para:

- Qualidade garantida
- Atendimento personalizado
- Compra segura
- Envio rápido
- Embalagem especial
- Garantia
- Pagamento seguro

Todos os textos devem ser configuráveis.

---

# 24. Redes sociais

Criar seção visual para redes sociais.

Pode apresentar:

- Fotos
- Vídeos
- Produtos
- Conteúdo da marca

Links:

- Instagram
- Facebook
- TikTok
- WhatsApp

Se os links não forem fornecidos, usar placeholders.

---

# 25. Footer

Criar footer completo.

## Loja

- Sobre nós
- Contato
- Catálogo
- Novidades

## Categorias

- Joias
- Semi Joias
- Perfumes
- Kits

## Atendimento

- WhatsApp
- Instagram
- E-mail
- Horário

## Políticas

- Privacidade
- Termos
- Trocas
- Garantia

Adicionar:

- Logo
- Redes sociais
- Copyright

---

# 26. Experiência mobile

O mobile deve ser tratado como prioridade.

Implementar:

- Menu mobile
- Carrinho acessível
- Botões grandes
- Swipe nos produtos
- Galeria por gesto
- Filtros em drawer
- Cards adaptáveis
- Tipografia responsiva

Evitar:

- Texto pequeno
- Botões difíceis de tocar
- Elementos cortados
- Scroll horizontal acidental
- Animações pesadas

---

# 27. Responsividade

Testar pelo menos:

- 320px
- 375px
- 390px
- 414px
- 768px
- 1024px
- 1280px
- 1440px
- 1920px

O layout deve se adaptar corretamente.

---

# 28. Microinterações

Adicionar:

- Hover em botões
- Favorito com animação
- Produto adicionado ao carrinho
- Toast de confirmação
- Loading elegante
- Skeleton loading
- Transição entre páginas
- Animação de filtros
- Contador do carrinho
- Feedback visual das ações

Tudo deve ser rápido e elegante.

---

# 29. Transições entre páginas

Utilizar transições suaves:

- Fade
- Fade + slide
- Scale muito leve

Não utilizar transições lentas que atrapalhem a navegação.

---

# 30. Cursor e efeitos especiais

No desktop, pode utilizar:

- Cursor personalizado discreto
- Efeito magnético nos botões
- Brilho acompanhando o cursor
- Parallax

Todos os efeitos devem:

- Ser leves.
- Ser desativados no mobile quando necessário.
- Não prejudicar acessibilidade.
- Não prejudicar performance.

---

# 31. Acessibilidade

Implementar:

- Contraste adequado
- Alt nas imagens
- Navegação por teclado
- Focus states
- Labels
- Botões acessíveis
- ARIA quando necessário
- Respeito a `prefers-reduced-motion`

Quando o usuário solicitar redução de movimento, remover ou reduzir animações complexas.

---

# 32. Performance

Implementar quando apropriado:

- Lazy loading
- Otimização de imagens
- WebP/AVIF
- Code splitting
- Componentização
- Cache
- Skeleton loading
- Compressão
- Redução de JavaScript desnecessário

Imagens 3D e vídeos não podem prejudicar significativamente o carregamento.

---

# 33. SEO

Cada produto deve possuir:

- Title
- Description
- URL amigável
- Open Graph
- Imagem de compartilhamento
- Structured Data quando apropriado

Exemplo:

`/produto/anel-solitario-dourado`

Evitar URLs como:

`/produto?id=123`

---

# 34. Estrutura de dados

Preparar produtos para campos como:

```text
id
name
slug
category
subcategory
brand
description
shortDescription
price
compareAtPrice
discount
images
thumbnail
stock
sku
material
color
size
weight
tags
featured
new
bestSeller
promotion
createdAt
updatedAt
```

Campos específicos devem ser opcionais de acordo com a categoria.

---

# 35. Administração

Se houver backend, criar área administrativa.

## Produtos

- Criar
- Editar
- Excluir
- Ativar
- Desativar
- Alterar preço
- Alterar estoque
- Adicionar fotos
- Criar categorias
- Criar promoções

## Pedidos

- Visualizar
- Alterar status
- Consultar detalhes

## Categorias

- Criar
- Editar
- Excluir
- Organizar

## Loja

Configurar:

- Nome
- Logo
- WhatsApp
- Instagram
- E-mail
- Endereço
- Horários
- Redes sociais

---

# 36. Dashboard administrativo

Criar dashboard com:

- Total de produtos
- Produtos ativos
- Produtos em promoção
- Produtos sem estoque
- Pedidos
- Valor total dos pedidos
- Produtos mais visualizados
- Produtos mais vendidos

Utilizar gráficos somente quando houver dados reais.

---

# 37. Arquitetura

Organizar o código profissionalmente.

Utilizar:

- Componentes reutilizáveis
- Separação de responsabilidades
- Hooks
- Services
- Types
- Utils
- Config
- Constants
- Validação
- Tratamento de erros

Evitar:

- Arquivos gigantes
- Código duplicado
- Componentes monolíticos
- Valores hardcoded desnecessários
- Gambiarra
- Dependências desnecessárias

---

# 38. Tecnologias

Caso o projeto já possua uma stack definida, respeitá-la.

Se nenhuma stack estiver definida, uma sugestão é:

## Frontend

- React
- TypeScript
- Vite ou Next.js
- Tailwind CSS
- Framer Motion

## 3D

- Three.js
- React Three Fiber
- Drei

## Ícones

- Lucide React

## Validação

- Zod

Não instalar dezenas de bibliotecas sem necessidade.

---

# 39. Componentização

Criar componentes reutilizáveis, por exemplo:

```text
Header
Navbar
MobileMenu
Hero
CategoryCard
ProductCard
ProductGrid
ProductGallery
ProductDetails
FilterSidebar
FilterDrawer
SearchBar
Cart
CartItem
FavoriteButton
Toast
Modal
Footer
SectionTitle
Badge
Button
Loading
Skeleton
```

---

# 40. Estados da interface

## Loading

Mostrar skeleton.

## Erro

Mostrar mensagem amigável.

## Produto inexistente

Mostrar página 404 apropriada.

## Sem resultados

Mostrar:

> Não encontramos produtos para sua busca.

E sugerir outras categorias.

## Sem estoque

Mostrar:

> Produto indisponível.

---

# 41. Segurança

Se houver backend:

- Validar dados no servidor.
- Sanitizar entradas.
- Proteger endpoints.
- Implementar autenticação corretamente.
- Nunca expor secrets.
- Utilizar variáveis de ambiente.
- Não colocar senhas ou tokens diretamente no código.

Nunca confiar somente no frontend para regras de segurança.

---

# 42. Experiência premium

Adicionar detalhes que façam o site parecer realmente profissional:

- Loading inicial sofisticado
- Transição entre páginas
- Cursor premium no desktop
- Hover nos produtos
- Imagens em alta qualidade
- Seções com parallax
- Reflexos dourados
- Texturas discretas
- Glassmorphism quando apropriado
- Sombras suaves
- Bordas finas
- Espaçamento generoso
- Animações de entrada no scroll

A estética deve ser luxuosa, mas limpa.

---

# 43. Dark / Light Mode

Se fizer sentido, implementar:

## Dark Luxury

Preto + dourado + branco.

## Light Luxury

Off-white + preto + dourado.

A troca de tema deve possuir transição suave.

---

# 44. Páginas necessárias

Criar pelo menos:

```text
/
 /catalogo
 /joias
 /semi-joias
 /perfumes
 /novidades
 /ofertas
 /produto/[slug]
 /favoritos
 /carrinho
 /sobre
 /contato
 /politica-de-privacidade
 /termos
 /trocas-e-garantia
```

Se houver autenticação:

```text
/login
/cadastro
/minha-conta
/meus-pedidos
```

Se houver administração:

```text
/admin
/admin/produtos
/admin/categorias
/admin/pedidos
/admin/clientes
/admin/configuracoes
```

---

# 45. Fluxo principal do cliente

O fluxo principal deve ser:

```text
Home
  ↓
Categoria
  ↓
Catálogo
  ↓
Produto
  ↓
Adicionar ao carrinho
  ↓
Carrinho
  ↓
Revisar pedido
  ↓
Finalizar
  ↓
WhatsApp / Checkout
```

Reduzir etapas desnecessárias.

---

# 46. Conteúdo visual

As imagens dos produtos são parte fundamental do projeto.

Priorizar:

- Fundo elegante
- Boa iluminação
- Alta resolução
- Fotografia profissional
- Enquadramento consistente
- Destaque para detalhes
- Brilho natural de metais e pedras

Não utilizar imagens aleatórias que não combinem entre si.

Se forem utilizados placeholders, deixar isso claro.

---

# 47. Identidade da marca

Criar identidade visual consistente em:

- Botões
- Cards
- Header
- Footer
- Formulários
- Produtos
- Badges
- Ícones
- Animações

O usuário deve sentir que está navegando dentro de uma única marca.

---

# 48. Qualidade do código

Antes de finalizar:

1. Revisar todos os componentes.
2. Procurar código duplicado.
3. Corrigir erros.
4. Verificar imports.
5. Verificar responsividade.
6. Verificar console.
7. Verificar links.
8. Verificar navegação.
9. Verificar formulários.
10. Verificar carrinho.
11. Verificar favoritos.
12. Verificar filtros.
13. Verificar pesquisa.
14. Verificar animações.
15. Verificar acessibilidade.
16. Verificar performance.

Não considerar o projeto concluído apenas porque ele abre no navegador.

---

# 49. Testes

Testar:

- Navegação
- Pesquisa
- Filtros
- Ordenação
- Favoritos
- Carrinho
- Quantidades
- Checkout
- WhatsApp
- Responsividade
- Formulários
- Estados vazios
- Estados de erro
- Loading
- Links
- Menu mobile

Se houver backend, testar também:

- API
- Banco de dados
- Autenticação
- Autorização
- CRUD
- Validações
- Tratamento de erros

---

# 50. Não fazer

Não criar:

- Design genérico
- Interface parecida com template gratuito
- Excesso de dourado
- Excesso de animações
- Cards simples demais
- Layout apertado
- Texto ilegível
- Botões pequenos
- Imagens de baixa qualidade
- Código desorganizado
- Dados inventados
- Funcionalidades falsas
- Botões que não fazem nada

Se uma funcionalidade ainda não possuir backend, criar uma estrutura clara para integração futura em vez de fingir que ela funciona.

---

# 51. Prioridade das funcionalidades

## Prioridade 1

- Design premium
- Responsividade
- Catálogo
- Categorias
- Produtos
- Página do produto
- Pesquisa
- Filtros
- Carrinho
- WhatsApp

## Prioridade 2

- Favoritos
- Conta do cliente
- Pedidos
- Avaliações
- Promoções
- Kits

## Prioridade 3

- Dashboard
- Analytics
- 3D avançado
- Personalização
- Recursos avançados

---

# 52. Processo obrigatório de desenvolvimento

Não saia criando código imediatamente.

Primeiro:

1. Analise todo o projeto existente.
2. Identifique a stack.
3. Identifique a estrutura atual.
4. Identifique o que já está funcionando.
5. Identifique problemas.
6. Planeje a arquitetura.
7. Planeje os componentes.
8. Planeje as páginas.
9. Planeje o fluxo do usuário.
10. Depois implemente.

Se o projeto já possuir código, **não apague funcionalidades existentes sem analisar antes**.

Reaproveite o que estiver bem implementado.

---

# 53. Segunda revisão obrigatória

Depois da primeira implementação, faça uma segunda análise completa.

Procure:

- Falhas de UX
- Problemas de responsividade
- Bugs
- Layout quebrado
- Animações ruins
- Performance ruim
- Código duplicado
- Informações faltando
- Componentes que deveriam ser reutilizados
- Funcionalidades incompletas

Depois corrija os problemas encontrados.

Não entregue somente a primeira versão.

---

# 54. README

Criar README completo explicando:

- Objetivo do projeto
- Stack utilizada
- Requisitos
- Instalação
- Como executar
- Como configurar variáveis de ambiente
- Como adicionar produtos
- Como alterar informações da loja
- Como alterar imagens
- Como alterar cores
- Como configurar WhatsApp
- Como executar testes
- Como gerar build
- Como publicar
- Estrutura do projeto

---

# 55. Resultado esperado

O resultado final deve parecer uma verdadeira loja online premium de joias, semi joias e perfumes.

Ao abrir o site, o usuário deve imediatamente perceber:

> "Essa é uma loja sofisticada e profissional."

O site deve ser:

- Bonito
- Rápido
- Responsivo
- Elegante
- Fácil de usar
- Profissional
- Escalável
- Acessível
- Otimizado para vendas

A prioridade geral é:

**QUALIDADE > EXPERIÊNCIA DO USUÁRIO > PERFORMANCE > ESTÉTICA > COMPLEXIDADE**

O resultado deve ser uma experiência de catálogo premium para uma marca de **joias, semi joias e perfumes**, com forte identidade visual, excelente apresentação dos produtos e estrutura preparada para evoluir futuramente para um e-commerce completo.
