-- PJ Herbal Clinic security hardening.
-- This migration narrows the permissive policies introduced by earlier migrations.
-- It does not delete or rewrite business records.

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS a
    WHERE a.auth_user_id = auth.uid()
      AND a.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_admin_role(p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS a
    WHERE a.auth_user_id = auth.uid()
      AND a.is_active = true
      AND a.role::text = ANY (p_roles)
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_admin_role(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_admin_role(text[]) TO authenticated;

-- ADMIN USERS: authenticated users can see their own staff record.
-- Only active super administrators can administer staff accounts.
DROP POLICY IF EXISTS "authenticated_manage_admin_users" ON public.admin_users;
CREATE POLICY "admin_users_read_self_or_superadmin"
  ON public.admin_users FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid() OR public.has_admin_role(ARRAY['super_admin']));
CREATE POLICY "admin_users_superadmin_insert"
  ON public.admin_users FOR INSERT TO authenticated
  WITH CHECK (public.has_admin_role(ARRAY['super_admin']));
CREATE POLICY "admin_users_superadmin_update"
  ON public.admin_users FOR UPDATE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin']));
CREATE POLICY "admin_users_superadmin_delete"
  ON public.admin_users FOR DELETE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin']));

-- PRODUCTS: public catalog reads remain available; only authorized staff edit.
DROP POLICY IF EXISTS "public_read_products" ON public.products;
DROP POLICY IF EXISTS "products_public_read" ON public.products;
DROP POLICY IF EXISTS "authenticated_manage_products" ON public.products;
CREATE POLICY "products_public_read_active"
  ON public.products FOR SELECT TO anon, authenticated
  USING (is_active = true);
CREATE POLICY "products_admin_read_all"
  ON public.products FOR SELECT TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','inventory_manager']));
CREATE POLICY "products_admin_insert"
  ON public.products FOR INSERT TO authenticated
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','inventory_manager']));
CREATE POLICY "products_admin_update"
  ON public.products FOR UPDATE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','inventory_manager']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','inventory_manager']));
CREATE POLICY "products_admin_delete"
  ON public.products FOR DELETE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin']));

-- ORDERS: checkout can create an order; only authorized staff can read/update.
DROP POLICY IF EXISTS "authenticated_manage_orders" ON public.orders;
CREATE POLICY "orders_admin_read"
  ON public.orders FOR SELECT TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','sales_staff','customer_support']));
CREATE POLICY "orders_customer_read_own"
  ON public.orders FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "orders_admin_update"
  ON public.orders FOR UPDATE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','sales_staff','customer_support']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','sales_staff','customer_support']));
CREATE POLICY "orders_superadmin_delete"
  ON public.orders FOR DELETE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin']));

-- ORDER ITEMS: visibility follows ownership of the parent order or staff role.
DROP POLICY IF EXISTS "authenticated_manage_order_items" ON public.order_items;
CREATE POLICY "order_items_admin_read"
  ON public.order_items FOR SELECT TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','sales_staff','customer_support']));
CREATE POLICY "order_items_customer_read_own"
  ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders AS o
    WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
  ));

-- CUSTOMERS: customers see only their own profile; authorized staff handle support.
DROP POLICY IF EXISTS "authenticated_manage_customers" ON public.customers;
CREATE POLICY "customers_read_own_or_staff"
  ON public.customers FOR SELECT TO authenticated
  USING (
    auth_user_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin','admin','sales_staff','customer_support'])
  );
CREATE POLICY "customers_staff_update"
  ON public.customers FOR UPDATE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','customer_support']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','customer_support']));
CREATE POLICY "customers_superadmin_delete"
  ON public.customers FOR DELETE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin']));

-- AUDIT LOG: append-only for authorized staff; no client-side update/delete.
DROP POLICY IF EXISTS "authenticated_manage_audit_log" ON public.audit_log;
DROP POLICY IF EXISTS "public_insert_audit_log" ON public.audit_log;
CREATE POLICY "audit_log_admin_read"
  ON public.audit_log FOR SELECT TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin']));
CREATE POLICY "audit_log_admin_insert"
  ON public.audit_log FOR INSERT TO authenticated
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin']));

-- PROMOTIONS: public may read active codes; only marketing/admin roles manage them.
DROP POLICY IF EXISTS "authenticated_manage_promo_codes" ON public.promo_codes;
CREATE POLICY "promo_codes_staff_read_all"
  ON public.promo_codes FOR SELECT TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']));
CREATE POLICY "promo_codes_staff_insert"
  ON public.promo_codes FOR INSERT TO authenticated
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']));
CREATE POLICY "promo_codes_staff_update"
  ON public.promo_codes FOR UPDATE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']));
CREATE POLICY "promo_codes_superadmin_delete"
  ON public.promo_codes FOR DELETE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin']));

-- BLOG: public published content remains readable; publishing is staff-only.
DROP POLICY IF EXISTS "authenticated_manage_blog_posts" ON public.blog_posts;
CREATE POLICY "blog_posts_staff_read_all"
  ON public.blog_posts FOR SELECT TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']));
CREATE POLICY "blog_posts_staff_insert"
  ON public.blog_posts FOR INSERT TO authenticated
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']));
CREATE POLICY "blog_posts_staff_update"
  ON public.blog_posts FOR UPDATE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']));
CREATE POLICY "blog_posts_superadmin_delete"
  ON public.blog_posts FOR DELETE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin']));

-- REFERRAL CLICKS: remove broad authenticated read; limit to marketing/admin staff.
DROP POLICY IF EXISTS "authenticated_read_referral_clicks" ON public.referral_clicks;
CREATE POLICY "referral_clicks_marketing_read"
  ON public.referral_clicks FOR SELECT TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin','admin','marketing_manager']));

-- NOTE: cart_items still uses a client-provided session_id. A safe replacement
-- requires migrating the cart flow to authenticated ownership or signed,
-- server-validated cart sessions; this migration intentionally does not lock
-- customers out of their existing carts.
