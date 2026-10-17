# 📖 Guia de Instalação - JOIAS Catálogo Premium

> Sistema completo de catálogo/admin para joias, semi joias e perfumes.  
> Pronto para instalar e usar no computador do comprador.

---

## 🖥️ Requisitos do Sistema

| Requisito | Versão Mínima | Recomendado |
|-----------|---------------|-------------|
| **Node.js** | 18.x | 20.x LTS |
| **npm** | 9.x | 10.x |
| **Sistema Operacional** | Windows 10+, macOS 12+, Ubuntu 20.04+ | Windows 11, macOS 14+, Ubuntu 22.04+ |
| **RAM** | 4 GB | 8 GB+ |
| **Espaço em Disco** | 2 GB | 5 GB+ |
| **Navegador** | Chrome 110+, Firefox 110+, Edge 110+, Safari 16+ | Versões mais recentes |

---

## 🚀 Instalação Rápida (Windows)

### Opção 1: Um Clique (Recomendado)
1. Extraia o arquivo `joias-app.zip` em uma pasta (ex: `C:\joias-app`)
2. Dê **duplo clique** em `start.bat`
3. Aguarde a instalação automática (primeira vez pode levar 2-5 min)
4. O navegador abrirá automaticamente em `http://localhost:3000`

### Opção 2: Linha de Comando
```cmd
cd C:\joias-app
start.bat
```

---

## 🐧 Instalação no Linux / macOS

```bash
# 1. Extrair e entrar na pasta
unzip joias-app.zip
cd joias-app

# 2. Dar permissão de execução
chmod +x start.sh

# 3. Executar
./start.sh
```

---

## ⚙️ Primeira Configuração

Na **primeira execução**, o script `setup-admin.cjs` será executado automaticamente:

```
🔐 Configurando credenciais do administrador...

📧 Email: admin@seulojas.com
🔑 Senha: xK9#mP2$vL5@ (gerada automaticamente)

✅ Arquivo .env criado com sucesso!

📋 Credenciais para login:
   Email: admin@seulojas.com
   Senha: xK9#mP2$vL5@
```

> **⚠️ IMPORTANTE**: Guarde a senha gerada! Ela não pode ser recuperada, apenas redefinida.

### Personalizar Credenciais (Opcional)
Se quiser definir seu próprio email/senha na primeira vez:

```cmd
# Windows
node setup-admin.cjs "seu@email.com" "SuaSenh@123"

# Linux/macOS
node setup-admin.cjs "seu@email.com" "SuaSenh@123"
```

**Requisitos da senha**: Mínimo 8 caracteres, com maiúscula, minúscula, número e símbolo.

---

## 🌐 Acessando o Sistema

Após o `start.bat` / `start.sh` finalizar o build:

| Área | URL | Credenciais |
|------|-----|-------------|
| **Loja (Cliente)** | `http://localhost:3000` | Cadastre-se na página |
| **Painel Admin** | `http://localhost:3000/admin` | Email/Senha do `.env` |
| **QR Code da Loja** | `http://localhost:3000/admin/qrcode` | Apenas admin logado |

### Acesso na Rede Local
Para acessar de **outros dispositivos** (celular, tablet, outro PC) na mesma rede Wi-Fi:

1. Descubra o IP do computador servidor:
   - **Windows**: `ipconfig` → procure "IPv4 Address"
   - **Linux/macOS**: `hostname -I` ou `ifconfig`

2. Acesse do outro dispositivo: `http://SEU-IP:3000`
   - Exemplo: `http://192.168.1.50:3000`

---

## 🔧 Estrutura de Pastas

```
joias-app/
├── .env                    # Credenciais admin (gerado automaticamente)
├── .env.example           # Template de configuração
├── setup-admin.cjs        # Script de configuração inicial
├── start.bat              # Inicializador Windows
├── start.sh               # Inicializador Linux/macOS
├── package.json           # Dependências e scripts
├── dist/                  # Build de produção (gerado no start)
├── node_modules/          # Dependências (gerado no start)
├── public/                # Assets estáticos
└── src/                   # Código fonte
    ├── components/        # Componentes React
    ├── pages/             # Páginas (Admin, Cliente, Auth)
    ├── stores/            # Estado global (Zustand)
    ├── lib/               # Utilitários (sync, crypto, images)
    ├── config/            # Configurações da loja
    ├── types/             # Tipos TypeScript
    └── data/              # Dados iniciais (produtos exemplo)
```

---

## 🔐 Segurança & Credenciais

### Onde ficam as senhas?
- **Admin**: Hash seguro (PBKDF2, 100k iterações) no `.env` → `VITE_ADMIN_PASSWORD_HASH`
- **Usuários**: Hash no localStorage do navegador (cada usuário tem seu hash)
- **Nunca** salvas em texto puro

### Recomendações de Segurança
1. ✅ Mude a senha padrão no primeiro login (Admin → Configurações → Admin)
2. ✅ Use HTTPS em produção (configure proxy reverso com Nginx + Let's Encrypt)
3. ✅ Não compartilhe o arquivo `.env`
4. ✅ Faça backups regulares (Admin → Configurações → Backup)

---

## 💾 Backup e Restauração

### Backup Automático (Recomendado)
Configure um agendador (Task Scheduler / cron) para rodar:

```cmd
# Windows - Backup diário às 02:00
schtasks /create /tn "JOIAS Backup" /tr "C:\joias-app\backup.bat" /sc daily /st 02:00
```

```bash
# Linux/macOS - Backup diário às 02:00 (crontab -e)
0 2 * * * cd /caminho/joias-app && node backup.js >> backup.log 2>&1
```

### Backup Manual
1. Acesse **Admin → Configurações → Backup**
2. Clique em **"Exportar Backup Completo"**
3. Salve o arquivo `backup-joias-YYYYMMDD.json` em local seguro

### Restauração
1. Admin → Configurações → Backup
2. Clique em **"Selecionar Arquivo JSON"**
3. Escolha o backup salvo
4. Confirme - **substituirá todos os dados atuais**

---

## 🛠️ Scripts Úteis

```json
// package.json scripts disponíveis
"dev": "vite",                    // Desenvolvimento com hot reload
"build": "tsc && vite build",     // Build de produção
"preview": "vite preview",        // Preview do build local
"lint": "oxlint",                 // Linting rápido
"typecheck": "tsc --noEmit"       // Verificação de tipos
```

### Desenvolvimento
```bash
npm run dev        # Inicia servidor de dev em http://localhost:5173
```

### Verificação de Qualidade
```bash
npm run lint       # Verifica código (oxlint)
npm run typecheck  # Verifica tipos TypeScript
```

### Banco de dados (Neon/Postgres)
```bash
npm run db:seed:admin    # Cria o primeiro administrador (lê a senha do ambiente)
npm run db:seed:catalog  # Semeia categorias + produtos + imagens do catálogo
                         # (idempotente: não sobrescreve edições do admin;
                         #  preços gravados em centavos)
```

### Testes
```bash
npm run test:auth    # Autenticação/sessões contra o banco (cria e apaga fixtures)
npm run test:prices  # Fluxo de preço: persistência, API pública, erros (cria e apaga fixtures)
npm run test:store   # Store do admin: servidor primeiro, rollback correto (sem banco)
```

> **Modelo monetário:** o banco guarda preços em **centavos inteiros** e a API
> pública/admin recebe e devolve **reais** (ex.: `149.9`). A conversão vive em
> `server/lib/money.ts` — não faça `* 100` em nenhum outro lugar do código.

---

## 🌍 Deploy em Produção

### Opção 1: VPS/Cloud (Recomendado)
1. Build: `npm run build` → gera pasta `dist/`
2. Configure Nginx/Apache servindo `dist/`
3. Proxy reverso para API se houver backend
4. SSL com Let's Encrypt (`certbot --nginx`)

### Opção 2: Vercel/Netlify (Static)
```bash
# Conectar repositório Git
# Build Command: npm run build
# Output Directory: dist
# SPA Redirect: configurar _redirects ou rewrites
```

### Opção 3: Docker
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 🐛 Solução de Problemas

| Problema | Solução |
|----------|---------|
| **`node` não encontrado** | Instale Node.js 18+ em nodejs.org |
| **Porta 3000 ocupada** | Edite `start.bat`/`start.sh` → mude `--port 3000` para `--port 3001` |
| **Erro no `npm install`** | Delete `node_modules` e `package-lock.json`, rode novamente |
| **Build falha (TypeScript)** | Rode `npm run typecheck` para ver erros detalhados |
| **Admin não logar** | Verifique `.env` tem `VITE_ADMIN_EMAIL` e `VITE_ADMIN_PASSWORD_HASH` |
| **Sync não funciona entre abas** | Use HTTPS ou `localhost` (BroadcastChannel precisa de origem segura) |
| **Imagens não carregam** | Verifique se upload foi feito pelo Admin → Mídia/Produtos |
| **Página branca no mobile** | Verifique console do navegador (F12) para erros JS |

---

## 📱 Testando Responsividade

Teste em:
- 📱 **Mobile**: 375px (iPhone SE), 390px (iPhone 12/13/14), 414px (Plus/Max)
- 📟 **Tablet**: 768px (iPad), 1024px (iPad Pro)
- 💻 **Desktop**: 1366px (notebook), 1920px (Full HD), 2560px (2K)

Use DevTools (F12) → Toggle Device Toolbar (Ctrl+Shift+M)

---

## 📞 Suporte

| Canal | Contato |
|-------|---------|
| **Email** | suporte@seudominio.com |
| **WhatsApp** | Configure no Admin → Configurações → Loja |
| **Issues** | GitHub Issues do repositório |

---

## 📄 Licença

Este software é licenciado para uso comercial do comprador.  
Redistribuição do código fonte não permitida sem autorização.

---

## ✅ Checklist Pós-Instalação

- [ ] `start.bat` / `start.sh` rodou sem erros
- [ ] Navegador abriu em `http://localhost:3000`
- [ ] Conseguiu logar em `/admin` com credenciais do `.env`
- [ ] Cadastrou um usuário teste em `/register`
- [ ] Logou como cliente em `/login`
- [ ] Acessou `/minha-conta` e `/meus-pedidos`
- [ ] Criou um produto no Admin → Produtos
- [ ] Produto apareceu na loja (catálogo/homepage)
- [ ] Testou carrinho e WhatsApp
- [ ] Fez backup inicial (Admin → Configurações → Backup)
- [ ] Alterou senha admin padrão (Admin → Configurações → Admin)
- [ ] Configurou dados da loja (Admin → Configurações → Loja)
- [ ] Testou em mobile (Chrome DevTools)
- [ ] Verificou console (F12) sem erros vermelhos

---

**🎉 Pronto! Seu catálogo premium está funcionando.**

> Dúvidas? Consulte `docs/ADMIN-MANUAL.md` para manual completo do painel administrativo.