#!/bin/bash

# JOIAS - Catálogo Premium de Joias & Perfumes
# Inicializador Automático para Linux/macOS

set -e

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║     JOIAS - Catálogo Premium de Joias & Perfumes        ║"
echo "║     Inicializador Automático                             ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Verificar se Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "[ERRO] Node.js não encontrado!"
    echo "Por favor, instale o Node.js 18+ em: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node --version)
echo "[OK] Node.js encontrado: $NODE_VERSION"

# Verificar se npm está disponível
if ! command -v npm &> /dev/null; then
    echo "[ERRO] npm não encontrado!"
    exit 1
fi

echo "[OK] npm disponível"
echo ""

# Verificar se .env existe, se não criar a partir do exemplo
if [ ! -f .env ]; then
    echo "[CONFIG] Primeira execução detectada - configurando credenciais do admin..."
    if [ -f .env.example ]; then
        node setup-admin.cjs
    else
        echo "[ERRO] Arquivo .env.example não encontrado!"
        exit 1
    fi
    echo ""
else
    echo "[OK] Arquivo .env já existe"
fi

# Instalar dependências se node_modules não existir
if [ ! -d "node_modules" ]; then
    echo "[INSTALL] Instalando dependências (pode demorar na primeira vez)..."
    npm install
    if [ $? -ne 0 ]; then
        echo "[ERRO] Falha ao instalar dependências"
        exit 1
    fi
    echo "[OK] Dependências instaladas"
else
    echo "[OK] Dependências já instaladas"
fi
echo ""

# Build de produção
echo "[BUILD] Gerando build de produção..."
npm run build
if [ $? -ne 0 ]; then
    echo "[ERRO] Falha no build de produção"
    exit 1
fi
echo "[OK] Build concluído"
echo ""

# Obter IP local para mostrar na mensagem
LOCAL_IP=$(hostname -I | awk '{print $1}' 2>/dev/null || ifconfig | grep 'inet ' | grep -v '127.0.0.1' | awk '{print $2}' | head -n1)

# Iniciar servidor de preview
echo "[START] Iniciando servidor em http://localhost:3000"
echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  Servidor rodando!                                       ║"
echo "║  - Acesse: http://localhost:3000                         ║"
echo "║  - Admin:  http://localhost:3000/admin                   ║"
if [ ! -z "$LOCAL_IP" ]; then
    echo "║  - Rede local: http://$LOCAL_IP:3000"
fi
echo "║                                                          ║"
echo "║  Pressione Ctrl+C para parar                             ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

npm run preview -- --port 3000 --host