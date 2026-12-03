import {
  pgTable,
  pgEnum,
  text,
  integer,
  boolean,
  serial,
  timestamp,
  date,
  index,
  uniqueIndex,
  check,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

/**
 * Schema Postgres (FASE A).
 *
 * Este arquivo NUNCA deve ser importado por modulo do cliente. Se algum
 * `import` apontar para ele a partir de `src/` (fora de `src/db/`), o Vite
 * passa a incluir o schema no bundle. Os unicos consumidores legidos sao
 * `server/db/index.ts` e o drizzle-kit.
 *
 * Convencoes:
 * - Valores monetarios em centavos (`integer`). `numeric` foi evitado de
 *   proposito: `numeric` volta como string no driver HTTP do Neon e isso
 *   forcaria parsing em toda borda. Centavos em `integer` sao exatos.
 * - Datas de negocio (`startDate`, `endDate`, `dueDate`) sao `date`, nao
 *   `timestamp`: sao dia civil, sem fuso, e nao devem ser deslocadas por
 *   conversao de timezone.
 * - `createdAt`/`updatedAt` sao `timestamp` UTC com `withTimezone`.
 * - Toda tabela que o cliente escreve passa a ter `updatedAt` para permitir
 *   reconciliacao pos-migracao.
 */

export const userRole = pgEnum('user_role', ['user', 'admin'])

// users ------------------------------------------------------------------
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull().default('user'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }).notNull(),
  lastLoginAt: timestamp('last_login_at', { mode: 'string', withTimezone: true }),
  passwordResetToken: text('password_reset_token'),
  passwordResetExpires: timestamp('password_reset_expires', { mode: 'string', withTimezone: true }),
}, (t) => [
  index('users_email_idx').on(t.email),
  index('users_password_reset_token_idx').on(t.passwordResetToken),
])

/**
 * Sessoes opacas.
 *
 * O token que vai no cookie e um valor aleatorio de alta entropia. O que se
 * persiste aqui e o SHA-256 dele, nunca o token. Consequencia: vazamento do
 * banco nao permite forjar sessoes.
 *
 * `revokedAt` existe para que trocar a senha ou um logout em massa invalide a
 * sessao imediatamente, em vez de esperar o TTL.
 */
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  tokenHash: text('token_hash').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { mode: 'string', withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { mode: 'string', withTimezone: true }),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  lastSeenAt: timestamp('last_seen_at', { mode: 'string', withTimezone: true }),
  userAgent: text('user_agent'),
  ip: text('ip'),
}, (t) => [
  check('sessions_expiry_after_creation', sql`${t.expiresAt} > ${t.createdAt}`),
  uniqueIndex('sessions_token_hash_idx').on(t.tokenHash),
  index('sessions_user_idx').on(t.userId),
  index('sessions_expires_idx').on(t.expiresAt),
])

/**
 * Log de auditoria de acoes administrativas.
 *
 * Gravado dentro da mesma transaction da acao auditada. Se a acao nao
 * happened, o log nao existe; se o log existe, a acao aconteceu.
 */
export const auditLog = pgTable('audit_log', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  entityId: text('entity_id'),
  before: text('before'), // JSON
  after: text('after'),   // JSON
  ip: text('ip'),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
}, (t) => [
  index('audit_log_user_idx').on(t.userId),
  index('audit_log_entity_idx').on(t.entity, t.entityId),
  index('audit_log_created_idx').on(t.createdAt),
])

// categories ---------------------------------------------------------------
export const categories = pgTable('categories', {
  id: text('category_id').primaryKey(), // ex: 'joias' | 'semi-joias' | 'perfumes'
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  image: text('image'),
  order: integer('order').default(0),
  featured: boolean('featured').default(false),
  active: boolean('active').default(true),
}, (t) => [
  index('categories_slug_idx').on(t.slug),
  index('categories_active_idx').on(t.active),
])

// products -----------------------------------------------------------------
export const products = pgTable('products', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  shortDescription: text('short_description'),
  richDescription: text('rich_description'),
  price: integer('price').notNull(),
  compareAtPrice: integer('compare_at_price'),
  discount: integer('discount'),
  stock: integer('stock').default(0),
  sku: text('sku'),
  tags: text('tags').array(),
  featured: boolean('featured').default(false),
  new: boolean('new').default(false),
  bestSeller: boolean('best_seller').default(false),
  promotion: boolean('promotion').default(false),
  badge: text('badge'),
  color: text('color'),
  size: text('size'),
  weight: text('weight'),
  benefits: text('benefits').array(),
  details: text('details'), // JSON
  kit: text('kit'),         // JSON
  isCustom: boolean('is_custom').default(false),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }).notNull(),

  categoryId: text('category_id').notNull().references(() => categories.id),
  subcategory: text('subcategory'),
}, (t) => [
  check('products_price_nonneg', sql`${t.price} >= 0`),
  check('products_stock_nonneg', sql`${t.stock} >= 0`),
  check('products_discount_range', sql`${t.discount} is null or (${t.discount} >= 0 and ${t.discount} <= 100)`),
])

export const productImages = pgTable('product_images', {
  id: serial('id').primaryKey(),
  productId: text('product_id').notNull().references(() => products.id),
  url: text('url').notNull(),
  position: integer('position').default(0),
}, (t) => [
  index('product_images_product_idx').on(t.productId),
])

/**
 * Invariantes de negocio no banco.
 *
 * Verifiquei por probe que, sem estes CHECKs, o Postgres ACEITA `stock = -5`
 * e `price = -100`. Integridade de estoque e dinheiro nao pode depender de
 * validacao em JavaScript: qualquer caminho de escrita que olvide a regra
 * corrompe dado. Um CHECK e a ultima linha de defesa e vale mesmo quando a
 * aplicacao valida.
 *
 * Implementados como `check()` do drizzle, que geram named CHECK constraints
 * e ficam visiveis em `information_schema.check_constraints`.
 */

export const storeConfig = pgTable('store_config', {
  id: text('id').primaryKey().default('singleton'),
  data: text('data').notNull(), // JSON StoreConfig
  updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }).notNull(),
})

/**
 * Midia: metadados apenas.
 *
 * O binario NAO fica nesta tabela. `url` aponta para object storage
 * (decisao D-3, ainda pendente). Enquanto D-3 nao for decidida, o admin
 * continua usando o upload data-URL atual e estas colunas ficam vazias --
 * e normal, e nao e um estado de erro.
 */
export const media = pgTable('media', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  width: integer('width'),
  height: integer('height'),
  storageKey: text('storage_key'),
  url: text('url'),
  alt: text('alt'),
  tags: text('tags').array(),
  uploadedBy: text('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }).notNull(),
}, (t) => [
  index('media_created_idx').on(t.createdAt),
])

// --------------------------------------------------------------------------
// Pedidos
// --------------------------------------------------------------------------

export const orderStatus = pgEnum('order_status', [
  'pending',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
])

/**
 * Cabecalho do pedido.
 *
 * Preco e frete sao recalculados no servidor a partir de `products.price` no
 * momento da criacao e persistidos aqui. O valor enviado pelo cliente nunca
 * e aceito: e por isso que `totalCents` e `shippingCents` existem como
 * coluna, em vez de derivarem da soma dos itens a cada leitura.
 */
export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),

  status: orderStatus('status').notNull().default('pending'),

  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone'),

  subtotalCents: integer('subtotal_cents').notNull(),
  discountCents: integer('discount_cents').notNull().default(0),
  shippingCents: integer('shipping_cents').notNull().default(0),
  totalCents: integer('total_cents').notNull(),

  paymentMethod: text('payment_method'),
  shippingAddress: text('shipping_address'), // JSON
  notes: text('notes'),

  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }).notNull(),
}, (t) => [
  check('orders_amounts_nonneg', sql`
    ${t.subtotalCents} >= 0 and ${t.discountCents} >= 0
    and ${t.shippingCents} >= 0 and ${t.totalCents} >= 0
  `),
  check('orders_total_consistent', sql`
    ${t.totalCents} = ${t.subtotalCents} - ${t.discountCents} + ${t.shippingCents}
  `),
  index('orders_user_idx').on(t.userId),
  index('orders_status_idx').on(t.status),
  index('orders_created_idx').on(t.createdAt),
])

/**
 * Linha do pedido.
 *
 * `productName` e `unitPriceCents` sao snapshot no momento da compra. Se o
 * preco do produto mudar depois, o historico do pedido nao pode mudar junto.
 */
export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: text('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'restrict' }),
  productName: text('product_name').notNull(),
  sku: text('sku'),
  unitPriceCents: integer('unit_price_cents').notNull(),
  quantity: integer('quantity').notNull(),
  lineTotalCents: integer('line_total_cents').notNull(),
}, (t) => [
  check('order_items_qty_positive', sql`${t.quantity} > 0`),
  check('order_items_amounts_nonneg', sql`${t.unitPriceCents} >= 0 and ${t.lineTotalCents} >= 0`),
  index('order_items_order_idx').on(t.orderId),
  index('order_items_product_idx').on(t.productId),
])

// --------------------------------------------------------------------------
// Estoque
// --------------------------------------------------------------------------

export const stockMovementType = pgEnum('stock_movement_type', [
  'in',
  'out',
  'adjustment',
])

/**
 * Movimentacao de estoque.
 *
 * `beforeQuantity`/`afterQuantity` sao gravados junto com a movimentacao para
 * que `products.stock` possa ser reconciliado a partir do historico. Sem
 * isso, um `stock` divergente nao tem como ser explicado.
 */
export const stockMovements = pgTable('stock_movements', {
  id: text('id').primaryKey(),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'restrict' }),
  type: stockMovementType('type').notNull(),
  quantity: integer('quantity').notNull(),
  beforeQuantity: integer('before_quantity'),
  afterQuantity: integer('after_quantity'),
  reason: text('reason'),
  reference: text('reference'),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
}, (t) => [
  check('stock_movements_qty_nonzero', sql`${t.quantity} <> 0`),
  index('stock_movements_product_idx').on(t.productId),
  index('stock_movements_created_idx').on(t.createdAt),
])

// --------------------------------------------------------------------------
// Financeiro
// --------------------------------------------------------------------------

export const financeType = pgEnum('finance_type', ['income', 'expense'])

export const financeRecords = pgTable('finance_records', {
  id: text('id').primaryKey(),
  type: financeType('type').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  /** Centavos. Negativo nunca: o sinal vem de `type`. */
  amountCents: integer('amount_cents').notNull(),
  date: date('date').notNull(),
  orderId: text('order_id').references(() => orders.id, { onDelete: 'set null' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }).notNull(),
}, (t) => [
  check('finance_amount_positive', sql`${t.amountCents} > 0`),
  index('finance_records_date_idx').on(t.date),
  index('finance_records_type_idx').on(t.type),
])

// --------------------------------------------------------------------------
// Promocoes
// --------------------------------------------------------------------------

export const promotionType = pgEnum('promotion_type', ['coupon', 'scheduled', 'badge'])
export const discountType = pgEnum('discount_type', ['percent', 'fixed'])

/**
 * Promocao.
 *
 * O desconto e aplicado no servidor. Um `coupon` precisa de `code` unico
 * para poder ser validado; `productIds`/`categoryIds` sao JSON text porque
 * nao ha tabela de vinculo e o conjunto e sempre lido inteiro.
 */
export const promotions = pgTable('promotions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: promotionType('type').notNull(),
  code: text('code'),
  discountType: discountType('discount_type').notNull(),
  discountValue: integer('discount_value').notNull(),
  minAmountCents: integer('min_amount_cents'),
  maxUses: integer('max_uses'),
  usedCount: integer('used_count').notNull().default(0),
  productIds: text('product_ids'), // JSON array
  categoryIds: text('category_ids'), // JSON array
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }).notNull(),
}, (t) => [
  check('promotions_value_nonneg', sql`${t.discountValue} >= 0`),
  check('promotions_percent_range', sql`${t.discountType} <> 'percent' or ${t.discountValue} <= 100`),
  check('promotions_used_nonneg', sql`${t.usedCount} >= 0`),
  check('promotions_window_ordered', sql`${t.endDate} >= ${t.startDate}`),
  uniqueIndex('promotions_code_idx').on(t.code),
  index('promotions_active_idx').on(t.active),
  index('promotions_window_idx').on(t.startDate, t.endDate),
])

// Tipos derivados (DR SOA)
export type ProductRow = typeof products.$inferSelect
export type CategoryRow = typeof categories.$inferSelect
export type UserRow = typeof users.$inferSelect
export type StoreConfigRow = typeof storeConfig.$inferSelect
export type ProductImageRow = typeof productImages.$inferSelect
export type SessionRow = typeof sessions.$inferSelect
export type AuditLogRow = typeof auditLog.$inferSelect
export type MediaRow = typeof media.$inferSelect
export type OrderRow = typeof orders.$inferSelect
export type OrderItemRow = typeof orderItems.$inferSelect
export type StockMovementRow = typeof stockMovements.$inferSelect
export type FinanceRecordRow = typeof financeRecords.$inferSelect
export type PromotionRow = typeof promotions.$inferSelect
