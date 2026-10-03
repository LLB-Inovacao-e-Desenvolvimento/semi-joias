ALTER TABLE "finance_records" ADD CONSTRAINT "finance_amount_positive" CHECK ("finance_records"."amount_cents" > 0);--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_qty_positive" CHECK ("order_items"."quantity" > 0);--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_amounts_nonneg" CHECK ("order_items"."unit_price_cents" >= 0 and "order_items"."line_total_cents" >= 0);--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_amounts_nonneg" CHECK (
    "orders"."subtotal_cents" >= 0 and "orders"."discount_cents" >= 0
    and "orders"."shipping_cents" >= 0 and "orders"."total_cents" >= 0
  );--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_consistent" CHECK (
    "orders"."total_cents" = "orders"."subtotal_cents" - "orders"."discount_cents" + "orders"."shipping_cents"
  );--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_price_nonneg" CHECK ("products"."price" >= 0);--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_stock_nonneg" CHECK ("products"."stock" >= 0);--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_discount_range" CHECK ("products"."discount" is null or ("products"."discount" >= 0 and "products"."discount" <= 100));--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_value_nonneg" CHECK ("promotions"."discount_value" >= 0);--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_percent_range" CHECK ("promotions"."discount_type" <> 'percent' or "promotions"."discount_value" <= 100);--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_used_nonneg" CHECK ("promotions"."used_count" >= 0);--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_window_ordered" CHECK ("promotions"."end_date" >= "promotions"."start_date");--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_expiry_after_creation" CHECK ("sessions"."expires_at" > "sessions"."created_at");--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_qty_nonzero" CHECK ("stock_movements"."quantity" <> 0);