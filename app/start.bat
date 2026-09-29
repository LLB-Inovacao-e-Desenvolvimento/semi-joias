@echo off
chcp 65001 >nul

echo.
echo ╔══════════════════════════════════════════════════════════╗
echo ║     JOIAS - Catálogo Premium de Joias & Perfumes        ║
echo ║     Inicializador Automático                             ║
echo ╚══════════════════════════════════════════════════════════╝
echo.

REM Verificar se Node.js está instalado
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Node.js não encontrado!
    echo Por favor, instale o Node.js 18+ em: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js encontrado: 
node --version

REM Verificar se npm está disponível
npm --version >nul 2>&1
if errorlevel 1 (
    echo [ERRO] npm não encontrado!
    pause
    exit /b 1
)

echo [OK] npm disponível
echo.

REM Verificar se .env existe, se não criar a partir do exemplo
if not exist .env (
    echo [CONFIG] Primeira execução detectada - configurando credenciais do admin...
    if exist .env.example (
        node setup-admin.cjs
    ) else (
        echo [ERRO] Arquivo .env.example não encontrado!
        pause
        exit /b 1
    )
    echo.
) else (
    echo [OK] Arquivo .env já existe
)

REM Instalar dependências se node_modules não existir
if not exist node_modules (
    echo [INSTALL] Instalando dependências (pode demorar na primeira vez)...
    npm install
    if errorlevel 1 (
        echo [ERRO] Falha ao instalar dependências
        pause
        exit /b 1
    )
    echo [OK] Dependências instaladas
) else (
    echo [OK] Dependências já instaladas
)
echo.

REM Build de produção
echo [BUILD] Gerando build de produção...
npm run build
if errorlevel 1 (
    echo [ERRO] Falha no build de produção
    pause
    exit /b 1
)
echo [OK] Build concluído
echo.

REM Iniciar servidor de preview
echo [START] Iniciando servidor em http://localhost:3000
echo.
echo ╔══════════════════════════════════════════════════════════╗
echo ║  Servidor rodando!                                       ║
echo ║  - Acesse: http://localhost:3000                         ║
echo ║  - Admin:  http://localhost:3000/admin                   ║
echo ║  - Para acessar de outros dispositivos na rede:          ║
echo ║    http://SEU-IP:3000                                    ║
echo ║                                                          ║
echo ║  Pressione Ctrl+C para parar                             ║
echo ╚══════════════════════════════════════════════════════════╝
echo.

npm run preview -- --port 3000 --host

pause