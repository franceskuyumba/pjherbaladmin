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

-- Keep social profile updates tied to the customer's own customer row.
DROP POLICY IF EXISTS customer_social_profiles_update_own ON public.customer_social_profiles;
CREATE POLICY customer_social_profiles_update_own ON public.customer_social_profiles
FOR UPDATE TO authenticated USING (auth_user_id = (select auth.uid()))
WITH CHECK (
  auth_user_id = (select auth.uid())
  AND EXISTS (SELECT 1 FROM public.customers c
    WHERE c.id = customer_id AND c.auth_user_id = (select auth.uid()))
);

-- Create customer and optional Eternal/social records when an account is registered.
CREATE OR REPLACE FUNCTION public.handle_new_pjherbal_customer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_customer_id uuid;
  v_name text;
  v_phone text;
  v_referral_code text;
  v_eternal_id text;
BEGIN
  v_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email,''),'@',1), 'Customer');
  v_phone := coalesce(nullif(trim(new.raw_user_meta_data->>'phone'), ''), 'Not provided');
  v_referral_code := 'PJ' || upper(substr(replace(new.id::text, '-', ''), 1, 10));

  INSERT INTO public.customers (auth_user_id, full_name, email, phone, referral_code)
  VALUES (new.id, v_name, new.email, v_phone, v_referral_code)
  ON CONFLICT (auth_user_id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone = CASE WHEN EXCLUDED.phone <> 'Not provided' THEN EXCLUDED.phone ELSE customers.phone END,
    updated_at = now()
  RETURNING id INTO v_customer_id;

  INSERT INTO public.customer_social_profiles (customer_id, auth_user_id, facebook_url, instagram_url, tiktok_url)
  VALUES (v_customer_id, new.id,
    nullif(trim(new.raw_user_meta_data->>'facebook_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'instagram_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'tiktok_url'), ''))
  ON CONFLICT (auth_user_id) DO UPDATE SET
    facebook_url = EXCLUDED.facebook_url, instagram_url = EXCLUDED.instagram_url,
    tiktok_url = EXCLUDED.tiktok_url, updated_at = now();

  v_eternal_id := nullif(trim(new.raw_user_meta_data->>'eternal_id'), '');
  IF v_eternal_id IS NOT NULL THEN
    INSERT INTO public.eternal_memberships (customer_id, auth_user_id, eternal_id)
    VALUES (v_customer_id, new.id, v_eternal_id)
    ON CONFLICT (auth_user_id) DO NOTHING;
  END IF;
  RETURN new;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_pjherbal_customer() FROM PUBLIC;
DROP TRIGGER IF EXISTS on_auth_user_created_pjherbal_customer ON auth.users;
CREATE TRIGGER on_auth_user_created_pjherbal_customer
AFTER INSERT ON auth.users FOR EACH ROW
EXECUTE FUNCTION public.handle_new_pjherbal_customer();

-- Admin verification updates the associated order only after explicit approval.
CREATE OR REPLACE FUNCTION public.apply_payment_submission_verification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'verified' AND OLD.status IS DISTINCT FROM NEW.status THEN
    UPDATE public.orders
    SET payment_status = 'paid',
        payment_ref = NEW.transaction_reference,
        verified_by = NEW.verified_by,
        verified_at = NEW.verified_at,
        payment_confirmed_notes = coalesce(NEW.admin_notes, 'Lipa Namba transaction verified by administrator'),
        order_status = CASE WHEN order_status = 'Pending' THEN 'Paid'::public.order_status_enum ELSE order_status END,
        updated_at = now()
    WHERE id = NEW.order_id AND payment_status::text = 'pending';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.apply_payment_submission_verification() FROM PUBLIC;
DROP TRIGGER IF EXISTS payment_submission_verified_update_order ON public.payment_submissions;
CREATE TRIGGER payment_submission_verified_update_order
AFTER UPDATE OF status ON public.payment_submissions
FOR EACH ROW EXECUTE FUNCTION public.apply_payment_submission_verification();

-- Attribute referral conversions to the tracked click session.
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS referral_visitor_id uuid;
DROP POLICY IF EXISTS member_read_own_referral_clicks ON public.referral_clicks;
CREATE POLICY member_read_own_referral_clicks ON public.referral_clicks
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.customers c
    JOIN public.eternal_memberships em ON em.customer_id = c.id
    WHERE c.referral_code = referral_clicks.referral_code
      AND c.auth_user_id = (select auth.uid()) AND em.status = 'verified'
  )
);
CREATE OR REPLACE FUNCTION public.mark_referral_click_converted()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.referral_code IS NOT NULL AND NEW.referral_visitor_id IS NOT NULL THEN
    UPDATE public.referral_clicks SET converted = true, order_id = NEW.id
    WHERE id = (
      SELECT rc.id FROM public.referral_clicks rc
      WHERE rc.referral_code = NEW.referral_code AND rc.visitor_id = NEW.referral_visitor_id
      ORDER BY rc.clicked_at DESC LIMIT 1
    );
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.mark_referral_click_converted() FROM PUBLIC;
DROP TRIGGER IF EXISTS orders_mark_referral_conversion ON public.orders;
CREATE TRIGGER orders_mark_referral_conversion AFTER INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.mark_referral_click_converted();

-- Narrow administrator access to the actions required for review.
DROP POLICY IF EXISTS customer_social_profiles_admin_manage ON public.customer_social_profiles;
DROP POLICY IF EXISTS customer_social_profiles_admin_read ON public.customer_social_profiles;
CREATE POLICY customer_social_profiles_admin_read ON public.customer_social_profiles
FOR SELECT TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS eternal_memberships_admin_manage ON public.eternal_memberships;
DROP POLICY IF EXISTS eternal_memberships_admin_read ON public.eternal_memberships;
DROP POLICY IF EXISTS eternal_memberships_admin_update ON public.eternal_memberships;
CREATE POLICY eternal_memberships_admin_read ON public.eternal_memberships
FOR SELECT TO authenticated USING (private.is_admin());
CREATE POLICY eternal_memberships_admin_update ON public.eternal_memberships
FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS payment_submissions_admin_manage ON public.payment_submissions;
DROP POLICY IF EXISTS payment_submissions_admin_read ON public.payment_submissions;
DROP POLICY IF EXISTS payment_submissions_admin_update ON public.payment_submissions;
CREATE POLICY payment_submissions_admin_read ON public.payment_submissions
FOR SELECT TO authenticated USING (private.is_admin());
CREATE POLICY payment_submissions_admin_update ON public.payment_submissions
FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
