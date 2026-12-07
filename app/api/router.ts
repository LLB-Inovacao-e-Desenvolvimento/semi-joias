import * as adminCategories from '../server/api/admin/categories.js'
import * as adminProducts from '../server/api/admin/products.js'
import * as adminSession from '../server/api/admin/session.js'
import * as adminUsers from '../server/api/admin/users.js'
import * as authForgotPassword from '../server/api/auth/forgot-password.js'
import * as authLogin from '../server/api/auth/login.js'
import * as authLogout from '../server/api/auth/logout.js'
import * as authPassword from '../server/api/auth/password.js'
import * as authRegister from '../server/api/auth/register.js'
import * as authResetPassword from '../server/api/auth/reset-password.js'
import * as authSession from '../server/api/auth/session.js'
import * as categories from '../server/api/categories.js'
import * as products from '../server/api/products.js'
import * as storeConfig from '../server/api/store-config.js'
import * as syncStream from '../server/api/sync/stream.js'

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS'
type Handler = (request: Request) => Promise<Response> | Response
type RouteModule = Partial<Record<Method, Handler>>

/**
 * Tabela de rotas da API publica/admin.
 *
 * O plano Hobby da Vercel limita o deploy a 12 Serverless Functions e conta
 * UMA funcao por arquivo dentro de `api/`. Para nao estourar o limite, todos
 * os handlers vivem em `server/api/*` (que nao vira funcao) e este unico
 * entrypoint `api/router.ts` despacha por caminho. O `vercel.json` reescreve
 * `/api/:path*` para ca, preservando o `request.url` original.
 *
 * Ao adicionar um endpoint novo: crie o handler em `server/api/...` e registre
 * a rota aqui. Nao crie um arquivo novo dentro de `api/`.
 */
const routes: Record<string, RouteModule> = {
  '/api/products': products,
  '/api/categories': categories,
  '/api/store-config': storeConfig,
  '/api/auth/session': authSession,
  '/api/auth/login': authLogin,
  '/api/auth/logout': authLogout,
  '/api/auth/password': authPassword,
  '/api/auth/register': authRegister,
  '/api/auth/reset-password': authResetPassword,
  '/api/auth/forgot-password': authForgotPassword,
  '/api/admin/session': adminSession,
  '/api/admin/products': adminProducts,
  '/api/admin/categories': adminCategories,
  '/api/admin/users': adminUsers,
  '/api/sync/stream': syncStream,
}

function notFound(): Response {
  return Response.json(
    { error: { code: 'not_found', message: 'Rota nao encontrada.' } },
    { status: 404 },
  )
}

function methodNotAllowed(): Response {
  return Response.json(
    { error: { code: 'method_not_allowed', message: 'Metodo nao permitido.' } },
    { status: 405 },
  )
}

/**
 * Fetch handler unico (todas as rotas e metodos).
 *
 * A Vercel invoca os exports NOMEADOS por metodo (GET/POST/...), cada um com
 * um `Request` Web e esperando um `Response`. NAO use `export default` aqui:
 * no runtime Node da Vercel o export default e interpretado como o handler
 * classico `(req, res)`, e `new URL(request.url)` estoura com 500 em toda
 * requisicao. Os exports nomeados sao o mesmo contrato que os handlers
 * originais em `api/**` ja usavam.
 *
 * O despacho usa o caminho da propria requisicao
 * (`new URL(request.url).pathname`), que o rewrite do `vercel.json` preserva.
 * Em desenvolvimento, o plugin do `vite.config.ts` tambem entrega o `req.url`
 * original.
 */
async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url)
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  const route = routes[normalized]
  if (!route) return notFound()

  const method = request.method.toUpperCase() as Method
  const handlerForMethod = route[method]
  if (typeof handlerForMethod !== 'function') return methodNotAllowed()

  return handlerForMethod(request)
}

export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
  handle as HEAD,
  handle as OPTIONS,
}
