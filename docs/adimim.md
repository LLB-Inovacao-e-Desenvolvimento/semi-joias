# Especificação / Prompt — Sistema de Administração, Usuários e Sincronização em Tempo Real

## OBJETIVO PRINCIPAL

Aprimorar o sistema do catálogo/loja para que exista uma área administrativa completa, uma área de usuário com cadastro e login, autenticação segura e sincronização instantânea entre o que o administrador altera e o que os usuários visualizam.

O sistema deve ficar pronto para ser instalado e utilizado no computador do comprador, com aparência profissional, funcionamento estável, navegação intuitiva e sem depender de ajustes manuais após a instalação.

---

# 1. ÁREA DO ADMINISTRADOR

Criar uma área administrativa completa e protegida por login.

O administrador deve conseguir controlar praticamente todo o conteúdo e comportamento comercial do sistema sem precisar editar código.

## 1.1 Login do administrador

Criar uma página de login exclusiva para o administrador.

Campos:
- Gmail/e-mail do administrador
- Senha
- Botão "Entrar"
- Opção de mostrar/ocultar senha
- Mensagens claras de erro
- Validação dos campos

As credenciais administrativas devem ser configuráveis e armazenadas de forma segura. Não deixar senha exposta no código-fonte ou na interface pública.

Após o login correto, redirecionar para o painel administrativo.

Usuários comuns NÃO podem acessar a área administrativa.

---

# 2. DASHBOARD DO ADMIN

Criar um dashboard profissional com visão geral do sistema.

Exibir, quando aplicável:
- Quantidade de usuários cadastrados
- Quantidade de produtos
- Produtos ativos/inativos
- Categorias
- Produtos em destaque
- Produtos com estoque baixo
- Produtos sem estoque
- Últimas alterações realizadas
- Estatísticas de acesso/vendas, caso o sistema possua essa função
- Alertas importantes

Criar cards, gráficos ou indicadores quando fizer sentido.

---

# 3. GERENCIAMENTO DE PRODUTOS

O administrador deve conseguir:

- Criar produtos
- Editar produtos
- Excluir produtos
- Ativar/desativar produtos
- Alterar nome
- Alterar descrição
- Alterar preço
- Alterar preço promocional
- Alterar categoria
- Alterar estoque
- Definir produto como destaque
- Definir produto como novidade
- Alterar ordem de exibição
- Adicionar/remover imagens
- Trocar imagem principal
- Alterar informações complementares
- Adicionar etiquetas/badges, como "Novo", "Oferta" ou "Destaque"

Criar confirmação antes de ações destrutivas, como exclusão.

---

# 4. GERENCIAMENTO DE IMAGENS

O administrador deve ter controle total das imagens.

Permitir:
- Upload de imagens
- Troca de imagens
- Exclusão de imagens
- Definição da imagem principal
- Várias imagens por produto
- Pré-visualização
- Organização das imagens
- Reordenação das imagens
- Imagens para banners
- Imagens para categorias
- Imagens para a página inicial

Aceitar formatos comuns e validar tamanho/formato.

O sistema deve otimizar imagens quando necessário para não deixar a página lenta.

IMPORTANTE:
Qualquer imagem adicionada, removida, substituída ou reorganizada pelo administrador deve aparecer para o usuário imediatamente após a alteração, sem necessidade de editar manualmente o código.

---

# 5. CATEGORIAS

Criar gerenciamento completo de categorias.

O administrador poderá:
- Criar categorias
- Editar categorias
- Excluir categorias
- Ativar/desativar categorias
- Alterar nome
- Alterar descrição
- Alterar imagem da categoria
- Alterar ordem
- Definir categorias em destaque

As alterações devem ser refletidas automaticamente na área do usuário.

---

# 6. PÁGINA INICIAL

O administrador deve conseguir controlar a página inicial.

Permitir alterar:
- Banner principal
- Imagens
- Textos
- Títulos
- Subtítulos
- Produtos em destaque
- Produtos mais vendidos
- Novidades
- Categorias em destaque
- Ordem das seções
- Visibilidade das seções
- Banners promocionais
- Links/botões
- Informações institucionais

A animação 3D existente deve permanecer SOMENTE na página inicial, conforme a configuração definida para o projeto.

Criar uma configuração no painel administrativo para permitir ativar/desativar a animação 3D, caso isso seja desejado.

---

# 7. PREÇOS E PROMOÇÕES

O administrador deve poder:

- Alterar preços
- Criar preço promocional
- Ativar/desativar promoções
- Definir destaque de ofertas
- Alterar etiquetas promocionais
- Programar início/fim de promoções, se tecnicamente possível

Todas as mudanças devem ser refletidas imediatamente para os usuários.

---

# 8. ESTOQUE

Criar gerenciamento de estoque.

Permitir:
- Adicionar estoque
- Remover estoque
- Alterar quantidade manualmente
- Marcar como disponível
- Marcar como indisponível
- Definir limite de estoque baixo
- Visualizar produtos sem estoque
- Alertar estoque baixo

A disponibilidade exibida ao usuário deve acompanhar o estado real do sistema.

---

# 9. USUÁRIOS

Criar área administrativa para gerenciamento de usuários.

O administrador poderá:
- Visualizar usuários cadastrados
- Pesquisar usuários
- Filtrar usuários
- Visualizar informações permitidas
- Ativar/desativar conta
- Excluir conta
- Ver data de cadastro
- Controlar permissões quando houver diferentes níveis de acesso

Nunca exibir senhas dos usuários ao administrador.

---

# 10. CADASTRO DE USUÁRIOS

Criar uma página de cadastro.

Campos sugeridos:
- Nome
- E-mail
- Senha
- Confirmação de senha

Adicionar:
- Validação de e-mail
- Validação de senha
- Confirmação de senha
- Avisos de erro
- Proteção contra cadastros duplicados
- Termos de uso, se necessário

Depois do cadastro, o usuário poderá entrar pela página de login.

---

# 11. LOGIN DO USUÁRIO

Criar página de login separada da área administrativa.

Permitir:
- E-mail
- Senha
- Entrar
- Mostrar/ocultar senha
- Permanecer conectado, se aplicável
- Recuperação de senha, se houver backend/e-mail configurado

Após login, o usuário deve ser direcionado para a área correspondente.

---

# 12. PERFIL DO USUÁRIO

Criar uma área de perfil.

O usuário poderá:
- Visualizar nome
- Visualizar e-mail
- Editar dados permitidos
- Alterar senha
- Sair da conta

Nunca permitir que usuário comum acesse funções administrativas.

---

# 13. SINCRONIZAÇÃO INSTANTÂNEA

ESTE É UM REQUISITO CRÍTICO.

Toda alteração feita pelo administrador deve ser refletida na área do usuário automaticamente.

Isso inclui, entre outros:
- Produtos
- Preços
- Promoções
- Estoque
- Categorias
- Textos
- Banners
- Imagens
- Produtos em destaque
- Produtos removidos
- Produtos adicionados
- Ordem dos produtos
- Ordem das categorias
- Configurações da página inicial
- Ativação/desativação de elementos
- Animação 3D e suas configurações

O usuário não deve precisar atualizar manualmente a página sempre que possível.

Implementar sincronização em tempo real utilizando a arquitetura adequada ao projeto, como WebSocket, SSE, listeners em tempo real ou mecanismo equivalente.

Se o sistema utilizar banco de dados local, servidor local ou API, escolher a arquitetura que permita sincronização confiável entre painel administrativo e interface do usuário.

---

# 14. CONSISTÊNCIA DOS DADOS

Evitar situações em que:
- O administrador vê uma informação e o usuário vê outra
- Uma imagem antiga permanece em cache
- Um produto excluído continua aparecendo
- O preço atualizado não aparece
- O estoque fica desatualizado

Após qualquer alteração, atualizar os estados necessários e invalidar/atualizar caches corretamente.

Não usar dados fixos duplicados em vários arquivos.

O painel administrativo e a interface do usuário devem utilizar uma fonte de dados centralizada.

---

# 15. SEGURANÇA

Implementar boas práticas de segurança:

- Senhas armazenadas com hash seguro
- Sessões/autenticação protegidas
- Controle de permissões
- Rotas administrativas protegidas
- Validação de dados no frontend e backend
- Proteção contra acesso direto às rotas administrativas
- Não expor credenciais no frontend
- Não armazenar senhas em texto puro
- Sanitização/validação de entradas
- Proteção adequada para uploads
- Controle de tamanho e tipo de arquivos

---

# 16. EXPERIÊNCIA DO ADMINISTRADOR

O painel deve ser fácil de usar.

Adicionar:
- Menu lateral
- Dashboard
- Produtos
- Categorias
- Usuários
- Imagens/mídia
- Página inicial
- Promoções
- Estoque
- Configurações
- Logout

Adicionar feedback visual:
- "Produto salvo com sucesso"
- "Imagem atualizada"
- "Alteração publicada"
- "Usuário atualizado"
- "Erro ao salvar"

Evitar telas confusas e exigir o mínimo possível de conhecimento técnico.

---

# 17. RESPONSIVIDADE

O sistema deve funcionar corretamente em:
- Computador
- Notebook
- Tablet
- Celular

O painel administrativo pode priorizar desktop, mas não deve quebrar em telas menores.

---

# 18. DESEMPENHO

O sistema deve:
- Carregar imagens de forma otimizada
- Evitar requisições desnecessárias
- Utilizar cache corretamente
- Atualizar apenas os componentes necessários
- Evitar duplicação de dados
- Manter boa velocidade mesmo com muitos produtos e imagens

---

# 19. TRATAMENTO DE ERROS

Criar estados para:
- Carregamento
- Falha de conexão
- Falha ao salvar
- Upload inválido
- Login incorreto
- Cadastro inválido
- Produto não encontrado
- Sessão expirada

As mensagens devem ser compreensíveis para usuários não técnicos.

---

# 20. INSTALAÇÃO NO COMPUTADOR DO COMPRADOR

O projeto deve ser preparado para instalação e uso no computador do comprador.

Criar uma estrutura organizada para:
- Configurações
- Banco de dados
- Arquivos enviados
- Imagens
- Variáveis de ambiente
- Credenciais administrativas
- Inicialização do sistema

Não deixar informações sensíveis hardcoded no código.

Fornecer uma configuração inicial simples para que o comprador consiga definir as credenciais do administrador com segurança.

Se o sistema depender de servidor/backend, incluir tudo que for necessário para inicialização e funcionamento local ou explicar claramente as dependências.

---

# 21. REGRA DE OURO

O administrador deve ter controle centralizado do sistema.

Quando o administrador fizer qualquer alteração:

ADMIN ALTERA → DADO É SALVO → SISTEMA SINCRONIZA → USUÁRIO RECEBE A ALTERAÇÃO → INTERFACE ATUALIZA

Isso deve funcionar também para imagens.

Exemplo:

1. Administrador troca a imagem de um perfume.
2. A nova imagem é salva.
3. O sistema atualiza a fonte de dados.
4. A interface do usuário recebe a alteração.
5. A imagem antiga é removida/substituída.
6. O usuário passa a visualizar a nova imagem sem precisar alterar o código.

---

# 22. QUALIDADE FINAL

Antes de finalizar, testar:

- Cadastro
- Login do usuário
- Login do administrador
- Logout
- Controle de acesso
- CRUD de produtos
- CRUD de categorias
- Upload de imagens
- Troca de imagens
- Exclusão de imagens
- Alteração de preços
- Alteração de estoque
- Página inicial
- Animação 3D somente na página inicial
- Sincronização em tempo real
- Responsividade
- Tratamento de erros
- Persistência dos dados
- Segurança

Não entregar apenas uma interface visual.

Implementar o funcionamento real de ponta a ponta, com persistência de dados, autenticação, permissões e sincronização.

Se alguma função atualmente existente no projeto já estiver funcionando, preservar sua funcionalidade e melhorar apenas o necessário, evitando quebrar recursos existentes.

## RESULTADO ESPERADO

Entregar um sistema completo, profissional e pronto para uso, no qual:

- O usuário pode se cadastrar.
- O usuário pode fazer login.
- O administrador possui login próprio e protegido.
- O administrador possui um painel completo.
- O administrador consegue gerenciar produtos, imagens, categorias, preços, estoque, usuários e conteúdo.
- As alterações do administrador chegam automaticamente à área do usuário.
- Imagens também são sincronizadas.
- A página inicial é totalmente administrável.
- A animação 3D fica restrita à página inicial.
- O sistema possui segurança, persistência e controle de permissões.
- O projeto fica preparado para ser instalado no computador do comprador.

IMPORTANTE: antes de modificar a arquitetura, analisar o projeto existente e reutilizar o que já estiver correto. Não apagar funcionalidades existentes sem necessidade. Corrigir conflitos e integrar as novas funções à estrutura atual.
