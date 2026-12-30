-- PJ Herbal Clinic: harden exposed SECURITY DEFINER RPCs and archived tables.
-- Production changes were applied and verified against project tekwrcatjjqgcjnreygu.

-- Trigger-only functions must not be callable through PostgREST RPC.
ALTER FUNCTION public.apply_eternal_member_order_discount() SET search_path = '';
ALTER FUNCTION public.apply_payment_submission_verification() SET search_path = '';
ALTER FUNCTION public.create_member_commission_when_order_paid() SET search_path = '';
ALTER FUNCTION public.handle_new_pjherbal_customer() SET search_path = '';
ALTER FUNCTION public.mark_referral_click_converted() SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.apply_eternal_member_order_discount() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.apply_payment_submission_verification() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_member_commission_when_order_paid() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_pjherbal_customer() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_referral_click_converted() FROM PUBLIC, anon, authenticated;

-- Move privileged implementations into the non-exposed private schema.
CREATE OR REPLACE FUNCTION private.get_eternal_discount_preview(p_referral_code text DEFAULT NULL)
RETURNS TABLE(discount_kind text, discount_rate numeric, referral_valid boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  own_member_id uuid;
  matched_member_id uuid;
BEGIN
  SELECT em.id INTO own_member_id
  FROM public.eternal_memberships AS em
  WHERE em.auth_user_id = (SELECT auth.uid())
    AND em.status = 'verified'
  ORDER BY em.verified_at DESC NULLS LAST
  LIMIT 1;

  IF own_member_id IS NOT NULL THEN
    RETURN QUERY SELECT 'eternal_member'::text, 5.00::numeric, false;
    RETURN;
  END IF;

  IF NULLIF(trim(coalesce(p_referral_code, '')), '') IS NOT NULL THEN
    SELECT em.id INTO matched_member_id
    FROM public.eternal_memberships AS em
    WHERE upper(em.eternal_id) = upper(trim(p_referral_code))
      AND em.status = 'verified'
      AND em.auth_user_id <> coalesce(
        (SELECT auth.uid()),
        '00000000-0000-0000-0000-000000000000'::uuid
      )
    LIMIT 1;

    IF matched_member_id IS NOT NULL THEN
      RETURN QUERY SELECT 'referral'::text, 3.00::numeric, true;
      RETURN;
    END IF;
  END IF;

  RETURN QUERY SELECT 'none'::text, 0.00::numeric, false;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_eternal_discount_preview(p_referral_code text DEFAULT NULL)
RETURNS TABLE(discount_kind text, discount_rate numeric, referral_valid boolean)
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $function$
  SELECT * FROM private.get_eternal_discount_preview(p_referral_code);
$function$;

REVOKE ALL ON FUNCTION private.get_eternal_discount_preview(text) FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.get_eternal_discount_preview(text) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_eternal_discount_preview(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_eternal_discount_preview(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.mark_member_commission_paid(
  p_commission_id uuid,
  p_payment_reference text DEFAULT NULL,
  p_admin_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  UPDATE public.member_referral_commissions
  SET status = 'paid',
      paid_by = (SELECT auth.uid()),
      paid_at = now(),
      payment_reference = NULLIF(trim(p_payment_reference), ''),
      admin_note = NULLIF(trim(p_admin_note), ''),
      updated_at = now()
  WHERE id = p_commission_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending commission was not found or has already been processed';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.mark_member_commission_paid(
  p_commission_id uuid,
  p_payment_reference text DEFAULT NULL,
  p_admin_note text DEFAULT NULL
)
RETURNS void
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $function$
  SELECT private.mark_member_commission_paid(
    p_commission_id, p_payment_reference, p_admin_note
  );
$function$;

REVOKE ALL ON FUNCTION private.mark_member_commission_paid(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.mark_member_commission_paid(uuid, text, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.mark_member_commission_paid(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_member_commission_paid(uuid, text, text) TO authenticated, service_role;

-- Archived category snapshots remain stored but are not accessible to API clients.
REVOKE ALL ON TABLE
  public.categories_backup_20261022,
  public.product_category_backup_20261022,
  public.product_category_backup_brain_focus_20261022
FROM anon, authenticated;

DROP POLICY IF EXISTS categories_backup_deny_client_access ON public.categories_backup_20261022;
CREATE POLICY categories_backup_deny_client_access
  ON public.categories_backup_20261022 FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS product_category_backup_deny_client_access ON public.product_category_backup_20261022;
CREATE POLICY product_category_backup_deny_client_access
  ON public.product_category_backup_20261022 FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS product_category_backup_brain_focus_deny_client_access ON public.product_category_backup_brain_focus_20261022;
CREATE POLICY product_category_backup_brain_focus_deny_client_access
  ON public.product_category_backup_brain_focus_20261022 FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);
