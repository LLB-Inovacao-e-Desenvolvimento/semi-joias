import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import fs from 'node:fs'

/**
 * Middleware que serve as rotas de API (arquivos .ts dentro de "api/")
 * durante "vite dev" e "vite preview", sem precisar da Vercel.
 * Em producao o runtime oficial cuida. Os handlers seguem a especificacao
 * Web de Request e Response, entao aqui so convertemos de Node para Web.
 */
function localApiPlugin(envDir: string): Plugin {
  // Carrega .env para process.env. O codigo de backend acessa
  // process.env.DATABASE_URL, mas o Vite so injeta VITE_* automaticamente.
  const env = loadEnv('development', envDir, '')
  for (const [key, value] of Object.entries(env)) {
    if (!process.env[key]) process.env[key] = value
  }

  return {
    name: 'local-api-routes',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()

        const pathname = req.url.split('?')[0]
        const relPath = pathname.replace(/^\/api\//, '').replace(/\/$/, '')

        // 1) Tenta uma rota literal (ex.: api/foo.ts dedicado).
        // 2) Se nao existir, usa o entrypoint unico api/router.ts, que despacha
        //    por caminho — mesmo comportamento do rewrite no vercel.json.
        const segments = relPath.split('/')
        let matchedPath = ''
        for (let i = 0; i < segments.length; i++) {
          const testPath = path.resolve(envDir, 'api', segments.slice(0, i + 1).join('/') + '.ts')
          if (fs.existsSync(testPath)) {
            matchedPath = testPath
          }
        }
        if (!matchedPath) {
          const routerPath = path.resolve(envDir, 'api', 'router.ts')
          if (fs.existsSync(routerPath)) matchedPath = routerPath
        }

        if (!matchedPath) {
          return next()
        }

        try {
          const mod = await server.ssrLoadModule(matchedPath)
          const method = (req.method || 'GET').toUpperCase()
          // `default` = fetch handler unico (recebe todos os metodos).
          // Caso contrario, usa o export nomeado do metodo (GET/POST/...).
          const handler = typeof mod.default === 'function' ? mod.default : mod[method]

          if (typeof handler !== 'function') {
            res.statusCode = 405
            res.setHeader('content-type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ error: { code: 'method_not_allowed', message: 'Metodo nao permitido.' } }))
            return
          }

          const rawBody = await new Promise<string>((resolve, reject) => {
            let buf = ''
            req.on('data', (chunk) => { buf += chunk })
            req.on('end', () => resolve(buf))
            req.on('error', reject)
          })

          const headers = new Headers()
          for (const [key, value] of Object.entries(req.headers)) {
            if (value !== undefined) {
              headers.set(key, Array.isArray(value) ? value.join(', ') : value)
            }
          }

          const origin = `http://${req.headers.host ?? 'localhost'}`
          const request = new Request(origin + req.url, {
            method,
            headers,
            body: method !== 'GET' && method !== 'HEAD' ? rawBody : undefined,
          })

          const response = await handler(request)

          res.statusCode = response.status
          response.headers.forEach((value: string, key: string) => {
            res.setHeader(key, value)
          })

          // Transmite o corpo em tempo real. `arrayBuffer()` esperaria o stream
          // fechar — o que nunca acontece em SSE (/api/sync/stream) enquanto a
          // conexao estiver aberta.
          if (!response.body || method === 'HEAD') {
            res.end()
            return
          }

          const reader = response.body.getReader()
          res.on('close', () => { void reader.cancel().catch(() => {}) })
          try {
            for (;;) {
              const { done, value } = await reader.read()
              if (done) break
              res.write(Buffer.from(value))
            }
          } finally {
            res.end()
          }
        } catch (err) {
          console.error(`[api] Erro em ${pathname}:`, err)
          res.statusCode = 500
          res.setHeader('content-type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: { code: 'internal_error', message: 'Erro interno no servidor.' } }))
        }
      })
    },
  }
}

export default defineConfig(() => ({
  plugins: [react(), tailwindcss(), localApiPlugin(process.cwd())],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    target: 'es2020',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
      },
      mangle: true,
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) {
            return 'react-vendor'
          }
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
            return 'motion'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons'
          }
          if (id.includes('node_modules/zustand')) {
            return 'state'
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
    cssCodeSplit: true,
    sourcemap: false,
  },
}))
