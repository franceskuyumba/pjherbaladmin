# PJ Herbal Clinic security remediation

## Scope and safety

- Changes are isolated on `security-audit-fixes`; production deployment is not part of this work.
- No product, price, image, order, customer, or inventory records were deleted or rewritten.
- The production Supabase project was inspected directly. Its live migration/policy state is newer than the migration files currently present on the GitHub default branch, so do not replay old migrations blindly.

## Implemented

### Application repository
- Replaced the old middleware behavior with a single middleware entrypoint at `src/middleware.ts`, beside `src/app`.
- Admin route access now checks the active staff row in `public.admin_users` using the authenticated user's ID. It does not authorize using user-editable `user_metadata.role`.
- Inactive, missing, or unreadable staff records fail closed and are redirected to the admin login.
- Removed the duplicate root `middleware.ts` entrypoint.
- Disabled production browser source maps.
- Added HSTS, content-type sniffing protection, clickjacking protection, referrer policy, and a restrictive camera/microphone Permissions Policy.
- Removed build settings that silently ignored TypeScript and ESLint errors.

### Live Supabase database
- Revoked direct API execution of five trigger-only SECURITY DEFINER functions. The database triggers remain attached.
- Set empty search paths on those privileged functions.
- Moved the privileged implementations of the Eternal discount preview and commission payout into the non-exposed `private` schema. Public wrappers are SECURITY INVOKER and retain the existing RPC signatures.
- Restricted commission payout RPC execution to authenticated users; the private implementation also checks administrator status.
- Revoked client-role table privileges on three archived category backup tables and added explicit deny-all RLS policies. The backup data remains intact.

## Verification completed

- Confirmed the five trigger functions remain attached to their existing database triggers.
- Verified `anon` and `authenticated` can no longer execute the five trigger-only functions.
- Verified the public discount-preview wrapper and commission-payout wrapper are SECURITY INVOKER.
- Verified the commission-payout wrapper is not executable by `anon`.
- Verified the three archived backup tables now have explicit deny-all policies.
- Re-ran Supabase security checks. The previous SECURITY DEFINER RPC warnings and backup-table no-policy findings are cleared.

## Outstanding items requiring owner action or a separate tested change

1. **Enable leaked-password protection.** Supabase Auth currently reports this setting as disabled. In the Supabase Dashboard, open Authentication settings / Password Security and enable leaked-password protection. The available connected tools do not expose this Auth setting.
2. **Rotate every administrator password created from the hard-coded credentials in historical migration files.** Treat those passwords as compromised because the repository is public. Do not reuse them. Also review Git history and use a coordinated secret-removal/history-rewrite process; deleting a string from the latest file alone does not erase old commits.
3. **Checkout price integrity.** The browser checkout currently calculates prices and totals from local cart data and inserts orders directly. A malicious client can alter those values. The durable fix is a server-side checkout endpoint/RPC that loads authoritative product prices, validates quantities and promo rules, and creates the order/items atomically, followed by removal of unrestricted guest order insertion. This needs a dedicated implementation and checkout regression tests; it has not been changed in this patch to avoid breaking live orders.
4. **Migration drift.** The live database contains later migrations and policies that are absent from the repository snapshot. Reconcile and commit the full migration history before future database resets or fresh environment provisioning.
5. **Build and deployment validation.** No local dependency installation/build or Vercel preview build has been run in this environment. Run `npm ci`, `npm run type-check`, and `npm run build` on this branch before merging. Do not deploy to production until the checkout and admin workflows have been regression-tested.

## Important interpretation

This is a remediation record, not a claim that every possible website vulnerability has been eliminated. The remaining items above are real blockers to calling the website fully secured.
