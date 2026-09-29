/**
 * Setup Admin - Gera hash seguro da senha usando Web Crypto API (nativo)
 * Uso: node setup-admin.cjs "admin@email.com" "senha123"
 * Se não passar argumentos, gera senha aleatória segura
 */

import { writeFileSync, existsSync, readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ENV_PATH = join(__dirname, '.env')
const EXAMPLE_PATH = join(__dirname, '.env.example')

// Web Crypto API - PBKDF2 com SHA-256, 100.000 iterações
async function hashPassword(password, salt = null) {
  const encoder = new TextEncoder()
  const saltBytes = salt || crypto.getRandomValues(new Uint8Array(16))
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  )
  
  const hashBytes = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  )
  
  const hashArray = new Uint8Array(hashBytes)
  const hashHex = Array.from(hashArray).map(b => b.toString(16).padStart(2, '0')).join('')
  const saltHex = Array.from(saltBytes).map(b => b.toString(16).padStart(2, '0')).join('')
  
  // Formato: algorithm$iterations$salt$hash
  return `PBKDF2$100000$${saltHex}$${hashHex}`
}

async function verifyPassword(password, storedHash) {
  const [algo, iterations, saltHex, hashHex] = storedHash.split('$')
  if (algo !== 'PBKDF2') throw new Error('Algoritmo não suportado')
  
  const saltBytes = new Uint8Array(saltHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)))
  const newHash = await hashPassword(password, saltBytes)
  return newHash === storedHash
}

async function main() {
  const [, , emailArg, passwordArg] = process.argv
  
  let email = emailArg || 'admin@loja.com'
  let password = passwordArg
  
  if (!password) {
    // Gerar senha segura aleatória: 12 chars, alfanumérico + símbolos
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    password = Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
    console.log('\n⚠️  Senha não fornecida. Gerada automaticamente:')
  }
  
  console.log('\n🔐 Configurando credenciais do administrador...')
  console.log(`📧 Email: ${email}`)
  console.log(`🔑 Senha: ${password}`)
  
  const hash = await hashPassword(password)
  
  let envContent = ''
  if (existsSync(ENV_PATH)) {
    envContent = readFileSync(ENV_PATH, 'utf-8')
  } else if (existsSync(EXAMPLE_PATH)) {
    envContent = readFileSync(EXAMPLE_PATH, 'utf-8')
  }
  
  // Atualizar ou adicionar as variáveis
  const lines = envContent.split('\n').filter(l => l.trim() && !l.startsWith('#'))
  const vars = {}
  lines.forEach(line => {
    const [key, ...val] = line.split('=')
    vars[key.trim()] = val.join('=').trim()
  })
  
  vars.VITE_ADMIN_EMAIL = email
  vars.VITE_ADMIN_PASSWORD_HASH = hash
  
  const newContent = Object.entries(vars)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n'
  
  writeFileSync(ENV_PATH, newContent)
  
  console.log('\n✅ Arquivo .env criado/atualizado com sucesso!')
  console.log(`📁 Local: ${ENV_PATH}`)
  console.log('\n📋 Credenciais para login:')
  console.log(`   Email: ${email}`)
  console.log(`   Senha: ${password}`)
  console.log('\n💾 Guarde a senha com segurança. Não é possível recuperá-la, apenas redefinir.')
  console.log('\n🚀 Para iniciar: npm run build && npm run preview -- --host\n')
}

main().catch(err => {
  console.error('❌ Erro:', err.message)
  process.exit(1)
})