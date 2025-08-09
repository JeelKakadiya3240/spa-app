# SPA Platform Audit — Main Problems and Recommended Fixes

Date: 2025-08-09  
Owner: Engineering

This audit highlights high-impact risks, correctness issues, and maintainability problems found in the current codebase. Each finding includes the exact files involved and concrete next steps.

---

## Executive Summary (Prioritized)

- Security: Multiple server routes use the Supabase service role and are publicly accessible; the debug environment route returns raw secrets. Middleware protects only `/dashboard` while most admin routes and server routes remain unguarded.
- Auth/RLS: The RLS migration introduces recursive/self-referential policies on `user_profiles`, leading to intermittent “RLS error loops” and failing reads/writes in parts of the app. Several admin mutations are still executed client‑side and depend on fragile RLS.
- Data/API correctness: A few API routes contain subtle Supabase client mistakes (e.g., `supabase.raw(...)`), missing `count` handling, and brittle `or()` search filters. There’s functional duplication (two “comprehensive packages” libraries) that will drift.
- DX/Consistency: Roles are defined inconsistently across code and policy, and there’s a mix of server/rpc/route patterns across modules.

If you only fix three things:
1) Lock down all “service role” API routes and the debug routes to admins; stop returning secret values.  
2) Replace recursive RLS policies with simple, non-recursive ones (or move admin paths to service-role server routes).  
3) Migrate remaining admin writes to server route handlers or server actions using the service role (RLS-agnostic), and keep client-side reads RLS-safe.

---

## 1) Security and exposure risks (Critical)

- Public debug endpoint leaks secrets
  - File: `app/api/debug/environment/route.ts` (original version in repo history)
  - Problem: It returns raw values for `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to the caller. Anyone who can hit this route can exfiltrate your service role.
  - Fix:
    - Never include secret values in response payloads. Mask values (e.g., `abc123•••7890`) or omit entirely.
    - Require admin authentication on this route (check a user session + role) and rate-limit.
    - Ensure any saved or earlier versions of this file are replaced with a masked/guarded version.

- Unprotected service-role routes
  - Files:
    - `app/api/clients/route.ts` (uses service role)
    - `app/api/treatments/route.ts` (service role; also falls back to mocks)
    - `app/api/treatment-addons/route.ts` (service role)
    - `app/api/appointments/integrated/route.ts` (service role)
  - Problem: These are powerful data access/mutation routes and appear accessible without server-side authorization checks.
  - Fix:
    - Add server-side auth guard (get session, load user profile, require `role in ('admin','owner','manager')`).
    - Optionally add a signed internal token check for automations.

- Middleware protects only `/dashboard`
  - File: `middleware.ts`
  - Problem: Only `/dashboard` is protected. Most `/admin/*` pages and `/api/*` routes are left unguarded.
  - Fix:
    - Expand matcher and gating logic to include `/admin` and sensitive API namespaces, or enforce checks inside the route handlers themselves.

- Public debug/admin endpoints are unauthenticated
  - Risk: Leaks database structure, RLS policies, partial key formats, and operational details to anyone.
  - Affected: 
    - `app/api/debug/environment/route.ts`
    - `app/api/debug/rls/route.ts`
    - `app/api/debug/database/route.ts`
    - `app/api/debug/auth/route.ts`
    - `app/api/debug/treatments/route.ts`
    - `app/api/debug/user-profile/route.ts`
  - Fix: Gate all `/api/debug/*` behind an admin check (bearer token or session), reuse the checkAdminAccess pattern from `app/api/users/reactivate/route.ts`. Return 403 for non-admins.

---

## 2) RLS design problems (High)

- Recursive/self-referential RLS on `user_profiles`
  - File: `supabase/migrations/20240108_auth_security_overhaul.sql`
  - Problem: Policies like “Admins can read all profiles” perform `SELECT` against `user_profiles` inside `USING`/`WITH CHECK` on `user_profiles`, which triggers RLS evaluation again → recursion. This produces intermittent failures and explains “RLS Policies: Error” in the debug UI.
  - Fix (simplest):
    - Keep a single non-recursive SELECT policy for authenticated users to read their own row:
      \`\`\`
      create policy "Select own profile"
      on public.user_profiles
      for select
      to authenticated
      using (id = auth.uid());
      \`\`\`
    - Avoid referencing `user_profiles` in policies on `user_profiles`. For admin access, either:
      - Gate via JWT custom claim in the policy (`auth.jwt() ->> 'role' = 'admin'`) without querying any table; or
      - Move admin operations to server routes using the service role (bypasses RLS) and do the authorization in application code.

- Client-side admin mutations rely on RLS
  - Files (examples):
    - `lib/user.ts` (`deactivateUser`, `reactivateUser`, `assignUserToLocation`, etc.) perform direct table updates from the browser client.
  - Problem: These rely on complex RLS correctness and are brittle (and easy to break with small policy changes).
  - Fix:
    - Move these admin mutations behind server route handlers or server actions that use the service role and enforce authorization on the server. Keep client only for reads where possible.

---

## 3) API correctness issues (High → Medium)

- Invalid Supabase query helper usage
  - File: `app/api/appointments/integrated/route.ts`
  - Problem: `supabase.raw("total_visits + 1")` is not a valid supabase-js query builder expression. This will fail at runtime.
  - Fix:
    - Use `rpc()` or perform the read‑modify‑write on the server:
      - Preferred: `await supabase.rpc('increment_client_visits', { client_id })`
      - Or: read row, then `update({ total_visits: row.total_visits + 1 })`

- Pagination count mishandling
  - File: `app/api/clients/route.ts`
  - Problem: Code reads `count` from `query` but does not request it. `const { data, error, count } = await query` yields `count === undefined`.
  - Fix:
    - Add count: `await query.select('*', { count: 'exact' })`
    - Or compute `has_more` using page size + explicit “next page” probe.

- Brittle `.or()` search with raw string interpolation
  - Files: `app/api/clients/route.ts`, `lib/enhanced-client-auth.ts`, `lib/client-auth.ts`
  - Problem: Input is directly interpolated into the PostgREST `.or()` string; commas or special chars can produce malformed filters.
  - Fix:
    - Sanitize input (strip commas and control chars), or split into multiple `.ilike()` filters chained with `.or()` using safe segments.
    - Consider `textSearch` with a configured FT index for robust search.

- Mixed role names across code vs. RLS
  - Files:
    - Code uses `admin|staff|user`, `admin|manager|owner|staff`, and `office|aesthetician|consultant`.
    - RLS policies check roles `admin|owner|manager|staff`.
  - Problem: Inconsistent role taxonomy leads to surprises in authorization checks.
  - Fix:
    - Define a single canonical enum for roles. Update RLS policies and code to match.

- Route modeling nits
  - Using DELETE with `?id=` query string is ok, but consider path params for clarity (`DELETE /api/appointments/:id`).
  - Several routes return both entities and derived fields; ensure stable response contracts to avoid frontend drift.

- Direct Postgres policy inspection via Neon without auth guard
  - Risk: `app/api/debug/rls/route.ts` exposes `pg_policy`, `pg_class`, `pg_namespace` details publicly, and uses `POSTGRES_URL` directly. This bypasses application RLS and reveals table/policy inventory to the public.
  - Affected:
    - `app/api/debug/rls/route.ts`
  - Fix: Require admin auth. Consider moving internals inspection to a local script or a secured admin-only job instead of a public route.

---

## 4) Consistency, duplication, and maintainability (Medium)

- Duplicated “comprehensive packages” libraries
  - Files: `lib/comprehensive-packages.ts` and `lib/comprehensive-packages-fixed.ts`
  - Problem: Substantial duplication with slightly different logic; risk of drift and bugs depending on import choice.
  - Fix:
    - Consolidate into one well‑tested module. If you need variants, use feature flags or parameters, not file duplication.

- Multiple “create-…” SQL scripts with “fixed/final/v2” suffixes
  - Problem: Hard to know the authoritative migration path; easy to apply the wrong one in new environments.
  - Fix:
    - Keep a single, ordered migration history. Mark obsolete scripts as archived in a separate folder or in docs, but do not ship them alongside production migrations.

- Redundant Supabase helpers
  - Files: `lib/supabase.ts`, `lib/supabase/server.ts`, `lib/supabase/client.ts`, plus ad hoc `createClient` usages in routes.
  - Problem: It’s unclear which client to use where; easier to accidentally use a browser client on the server or vice versa.
  - Fix:
    - Export a clear `createBrowserClient()` and `createServiceRoleClient()` with explicit typing and usage docs; enforce via lint rules or module boundaries.

- Service role client sprawl and import inconsistency
  - Risk: Accidental client-side bundling or misuse could expose the service role key.
  - Affected:
    - `lib/supabase/service-role.ts` (server-only)
    - `lib/supabase/server.ts` (not shown; multiple imports reference it)
    - Various routes import `createServiceRoleClient` from different paths: `@/lib/supabase`, `@/lib/supabase/server`, `@/lib/supabase/service-role`
  - Fix: Single server-only module that exports `createServiceRoleClient`. Enforce import path (e.g., `@/lib/supabase/server`) and add "server-only" in that file. Consider a “no-restricted-imports” ESLint rule to prevent client usage.

---

## 5) Data/logic observations (Medium)

- Timezone handling in bookings
  - File: `app/api/appointments/integrated/route.ts`
  - Problem: Combines `appointment_date` and `start_time` into `new Date()` without timezone normalization; can drift by user or server TZ.
  - Fix:
    - Store timestamps in UTC consistently. Accept ISO strings with timezone, or compute using `Date.UTC`.

- Mixed mock and real data paths
  - File: `app/api/treatments/route.ts` falls back to mocks when DB errors.
  - Problem: “Green” status in prod can hide real DB failures.
  - Fix:
    - Feature flag mocks for local/dev only; in prod, return proper errors and surface them in UI.

- N+1 avoidance vs. clarity
  - Files: packages modules perform “manual joins” to avoid broken foreign keys.
  - Note: This is a reasonable workaround. When schema stabilizes, replace with views or stable FK relations to reduce app logic.

- Examples contain incorrect/copy-paste-broken code that can confuse future changes
  - Risk: Engineers might copy examples with bugs into production.
  - Affected:
    - `examples/service-role-admin-report.ts`
      - Uses `.gte?.("created_at"...),` which is invalid syntax and will never compile.
      - Uses `count: "exact", head: true` and then reads `data?.length` — count is provided in the response metadata, not in `data` when `head:true`.
  - Fix: Correct examples and mark them clearly as examples. Provide a working pattern in comments (see “Fix Patterns” below).

- Querying auth.users via PostgREST (not supported)
  - Risk: Will fail on Supabase; auth schema is not exposed via PostgREST. Causes dev confusion and noisy logs.
  - Affected:
    - `app/api/debug/user-profile/route.ts`
      - Tries: `supabaseAdmin.from("auth.users").select(...)`
  - Fix: Use `supabase.auth.admin.listUsers` or `supabase.auth.admin.getUserById`. Keep table-level queries on public schema only.

---

## 6) Observability and operations (Medium)

- Debug endpoints are powerful but unauthenticated
  - Files: `/api/debug/*`
  - Fix:
    - Require admin, and never return sensitive values (mask env, do not echo credentials).
    - Log structured entries (status, error code, table) but redact PII.

- Inconsistent error shapes
  - Across routes (e.g., `success: true/false`, `message`, `error`, `details`) the fields vary.
  - Fix:
    - Standardize an API envelope: `{ success, data?, error?: { code, message }, meta? }`.

- Internal API calling itself during diagnostics (N+1 surface)
  - Risk: `app/api/debug/treatments/route.ts` calls `/api/locations`, `/api/treatments`, `/api/treatment-addons` via `fetch(origin/...)`; this can be noisy and fail under auth or middleware rules.
  - Affected:
    - `app/api/debug/treatments/route.ts`
  - Fix: Prefer directly calling library functions (e.g., `lib/locations.ts`, `lib/treatments.ts`) to test availability or wrap with internal service functions, not via HTTP.

- Diagnostics endpoints leak too much system metadata
  - Risk: Even with partial masking, `app/api/debug/environment/route.ts` reveals whether keys/URLs are set and “valid” by heuristics, providing attackers signal.
  - Affected:
    - `app/api/debug/environment/route.ts`
  - Fix: Gate behind admin; reduce responses to boolean “healthy/unhealthy” for non-admin (or return 404). Keep detailed diagnostics only for admins.

---

## 7) Prioritized Remediation Plan

1) Lock down and sanitize
   - Add server-side auth checks to all service-role API routes (`/api/clients`, `/api/treatments*`, `/api/treatment-addons*`, `/api/appointments/integrated`, `/api/debug/*`).
   - Stop returning keys in `/api/debug/environment` responses. Always mask values. Rate-limit and admin‑gate.

2) Fix RLS recursion on `user_profiles`
   - Remove/replace policies that reference `user_profiles` from within policies on `user_profiles`.
   - Keep a minimal non-recursive policy for authenticated users; use admin-only server routes with the service role for privileged ops.

3) Move admin mutations server-side
   - In `lib/user.ts` and similar modules, route all writes through server handlers or actions; client calls server API only.
   - Keep client reads RLS-safe and minimal.

4) Correct API mistakes and stabilize contracts
   - Replace `supabase.raw` with RPC or read‑modify‑write.
   - Add `count: 'exact'` where pagination depends on counts.
   - Sanitize inputs in `.or()` searches.

5) Reduce duplication and confusion
   - Consolidate package libraries; archive old SQL scripts and ensure a clean migration chain.
   - Clarify role taxonomy in shared types and update policies and code accordingly.

6) Hardening and DX
   - Normalize all timestamps to UTC; accept ISO strings with tz.
   - Replace production mock fallbacks with surfaced errors and clear UIs.
   - Add structured logs for all write APIs.

7) Standardize API error responses
   - Ensure all API routes return a consistent error response shape: `{ success, data?, error?: { code, message }, meta? }`.

8) Secure admin access for debug endpoints
   - Implement a shared admin guard utility (`lib/api-admin-guard.ts`) and use it across all `/api/debug/*` routes to enforce admin access.

9) Prevent client-side import of service role client
   - Create a server-only module for `createServiceRoleClient` and enforce its usage only on the server side.
   - Add ESLint rules to prevent importing the service role client into client components.

10) Document and enforce RLS policies
    - Document the minimum RLS policies required for the application.
    - Ensure policies are non-recursive to avoid deadlocks and recursion.

---

## 8) Quick Checks You Can Run Now

- Verify `/api/debug/environment` does not return full keys in `value` and is admin‑gated.
- Hit `/api/treatments` or `/api/treatment-addons` without a session: ensure access is denied (401/403). If not, lock down.
- Inspect `user_profiles` policies for any `SELECT FROM user_profiles` in `USING`/`WITH CHECK`; remove those.
- Search for `supabase.raw(` in the repo and replace usages.
- Search for `.or(` with interpolated user input containing commas; sanitize or split.
- Ensure all `/api/debug/*` routes require admin access and return consistent error responses.
- Verify `createServiceRoleClient` is only imported and used in server-side modules.

---

## 9) Notes on Images and Next.js (Low)

- When you render images, prefer `next/image` for performance and correct optimization over raw `<img>` tags. This helps prevent LCP regressions and image optimization errors during deployment [see Next.js guidance]. [^1][^4][^2][^5]
  - If you must use `<img>` (e.g., in `<picture>`), be explicit about formats and dimensions.

---

## Appendix — Files Referenced

- Policies/migrations: `supabase/migrations/20240108_auth_security_overhaul.sql`
- Debug endpoints: `app/api/debug/environment/route.ts`, `app/api/debug/rls/route.ts`, `app/api/debug/database/route.ts`, `app/api/debug/auth/route.ts`, `app/api/debug/treatments/route.ts`, `app/api/debug/user-profile/route.ts`
- Service-role API routes: `app/api/clients/route.ts`, `app/api/treatments/route.ts`, `app/api/treatment-addons/route.ts`, `app/api/appointments/integrated/route.ts`
- Client-side admin writes: `lib/user.ts`
- Appointments logic: `app/api/appointments/integrated/route.ts`
- Packages duplication: `lib/comprehensive-packages.ts` and `lib/comprehensive-packages-fixed.ts`
- Admin guard pattern: `app/api/users/reactivate/route.ts`
- Supabase clients: `lib/supabase/service-role.ts`, `lib/supabase/server.ts`, `lib/supabase.ts`, `lib/supabase/client.ts`
- Examples: `examples/service-role-admin-report.ts`
