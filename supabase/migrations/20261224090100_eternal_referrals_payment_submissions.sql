-- PJ Herbal: Eternal membership, referral attribution, and Lipa Namba payment submissions.
-- Additive only: preserves existing customer, product, order, and authentication records.

CREATE TABLE IF NOT EXISTS public.customer_social_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  facebook_url text,
  instagram_url text,
  tiktok_url text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_social_profiles_urls_check CHECK (
    (facebook_url IS NULL OR facebook_url ~* '^https?://') AND
    (instagram_url IS NULL OR instagram_url ~* '^https?://') AND
    (tiktok_url IS NULL OR tiktok_url ~* '^https?://')
  )
);

ALTER TABLE public.customer_social_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS customer_social_profiles_read_own ON public.customer_social_profiles;
CREATE POLICY customer_social_profiles_read_own ON public.customer_social_profiles
  FOR SELECT TO authenticated USING (auth_user_id = (select auth.uid()));
DROP POLICY IF EXISTS customer_social_profiles_insert_own ON public.customer_social_profiles;
CREATE POLICY customer_social_profiles_insert_own ON public.customer_social_profiles
  FOR INSERT TO authenticated WITH CHECK (
    auth_user_id = (select auth.uid()) AND EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.auth_user_id = (select auth.uid())
    )
  );
DROP POLICY IF EXISTS customer_social_profiles_update_own ON public.customer_social_profiles;
CREATE POLICY customer_social_profiles_update_own ON public.customer_social_profiles
  FOR UPDATE TO authenticated USING (auth_user_id = (select auth.uid()))
  WITH CHECK (auth_user_id = (select auth.uid()));
DROP POLICY IF EXISTS customer_social_profiles_admin_manage ON public.customer_social_profiles;
CREATE POLICY customer_social_profiles_admin_manage ON public.customer_social_profiles
  FOR ALL TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());

CREATE TABLE IF NOT EXISTS public.eternal_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  eternal_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  verified_by uuid REFERENCES auth.users(id),
  verified_at timestamptz,
  review_notes text,
  CONSTRAINT eternal_id_not_blank CHECK (length(trim(eternal_id)) BETWEEN 3 AND 80),
  CONSTRAINT eternal_verification_consistency CHECK (
    (status = 'verified' AND verified_by IS NOT NULL AND verified_at IS NOT NULL)
    OR (status <> 'verified')
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS eternal_memberships_eternal_id_lower_uidx
  ON public.eternal_memberships (lower(eternal_id));
ALTER TABLE public.eternal_memberships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS eternal_memberships_read_own ON public.eternal_memberships;
CREATE POLICY eternal_memberships_read_own ON public.eternal_memberships
  FOR SELECT TO authenticated USING (auth_user_id = (select auth.uid()));
DROP POLICY IF EXISTS eternal_memberships_insert_own ON public.eternal_memberships;
CREATE POLICY eternal_memberships_insert_own ON public.eternal_memberships
  FOR INSERT TO authenticated WITH CHECK (
    auth_user_id = (select auth.uid())
    AND status = 'pending'
    AND verified_by IS NULL
    AND verified_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.auth_user_id = (select auth.uid())
    )
  );
DROP POLICY IF EXISTS eternal_memberships_admin_manage ON public.eternal_memberships;
CREATE POLICY eternal_memberships_admin_manage ON public.eternal_memberships
  FOR ALL TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());

ALTER TABLE public.referral_clicks
  ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS landing_path text,
  ADD COLUMN IF NOT EXISTS visitor_id uuid;
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS referral_code text,
  ADD COLUMN IF NOT EXISTS referral_platform text;

CREATE INDEX IF NOT EXISTS idx_referral_clicks_platform_date
  ON public.referral_clicks (platform, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_referral_code
  ON public.orders (referral_code, created_at DESC);

CREATE OR REPLACE FUNCTION private.is_verified_eternal_referral_code(p_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.customers c
    JOIN public.eternal_memberships em ON em.customer_id = c.id
    WHERE c.referral_code = p_code
      AND c.is_active = true
      AND em.status = 'verified'
  );
$$;
REVOKE ALL ON FUNCTION private.is_verified_eternal_referral_code(text) FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_verified_eternal_referral_code(text) TO anon, authenticated;

DROP POLICY IF EXISTS public_insert_referral_clicks ON public.referral_clicks;
CREATE POLICY public_insert_referral_clicks ON public.referral_clicks
  FOR INSERT TO anon, authenticated WITH CHECK (
    private.is_verified_eternal_referral_code(referral_code)
    AND platform IN ('facebook','instagram','tiktok','whatsapp','direct')
  );

CREATE TABLE IF NOT EXISTS public.payment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_reference text NOT NULL,
  payment_method text NOT NULL DEFAULT 'Lipa Namba' CHECK (payment_method = 'Lipa Namba'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  verified_by uuid REFERENCES auth.users(id),
  verified_at timestamptz,
  admin_notes text,
  CONSTRAINT payment_submission_reference_not_blank CHECK (length(trim(transaction_reference)) BETWEEN 4 AND 120)
);
CREATE UNIQUE INDEX IF NOT EXISTS payment_submissions_reference_lower_uidx
  ON public.payment_submissions (lower(transaction_reference));
CREATE INDEX IF NOT EXISTS payment_submissions_order_idx
  ON public.payment_submissions (order_id, submitted_at DESC);
ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_submissions_read_own ON public.payment_submissions;
CREATE POLICY payment_submissions_read_own ON public.payment_submissions
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
DROP POLICY IF EXISTS payment_submissions_insert_own ON public.payment_submissions;
CREATE POLICY payment_submissions_insert_own ON public.payment_submissions
  FOR INSERT TO authenticated WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'pending'
    AND verified_by IS NULL
    AND verified_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = payment_submissions.order_id
        AND (o.user_id = (select auth.uid())
          OR lower(o.email) = lower(coalesce((select auth.jwt())->>'email','')))
        AND o.payment_method::text = 'Lipa Namba'
        AND o.payment_status::text = 'pending'
    )
  );
DROP POLICY IF EXISTS payment_submissions_admin_manage ON public.payment_submissions;
CREATE POLICY payment_submissions_admin_manage ON public.payment_submissions
  FOR ALL TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());

GRANT SELECT, INSERT ON public.payment_submissions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.eternal_memberships TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.customer_social_profiles TO authenticated;
