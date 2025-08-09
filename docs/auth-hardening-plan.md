# Authentication Hardening Plan (No changes applied yet)

Objective
- Build a production‑ready authentication and authorization foundation.
- Remove debug/diagnostic surfaces that could leak information.
- Standardize API authorization with a reusable guard and clear error semantics.

Current State (from repo overview)
- Several debug/diagnose endpoints exist under `app/api/debug/*` and related helpers.
- Admin checks are implemented ad‑hoc in some routes (`/api/users`, `/api/users/reactivate`, etc.).
- The session route uses development modes in some versions; production-only behavior is required.
- Service role clients appear in server code paths; we must ensure no service role usage from client code.

In Scope
1) Remove/retire debug endpoints and UIs:
   - `/api/debug/*` (auth, environment, database, rls, treatments, etc.)
   - Any debug pages that expose internals.
2) Centralize API authorization:
   - Introduce `lib/api-auth.ts` with:
     - `requireAuthApi(request)` → verifies session or Bearer token, confirms profile and active status.
     - `requireRoleApi(request, roles)`
     - `requireAdminApi(request)` → admin/owner only.
   - Standardize error responses: 401 (unauthenticated), 403 (forbidden).
3) Harden core auth routes:
   - `/api/users` (GET/POST) → must use `requireAdminApi`.
   - `/api/users/reactivate` → must use `requireAdminApi`.
   - `/api/auth/session` → production-only, no dev/mock logic, returns active profile or 401/403.
4) Service-role usage discipline:
   - Only used server-side after authorization is confirmed.
   - Never imported/used in client components.
5) Logging and rate limiting (design ready now, implement after guard lands):
   - Audit log entries for admin-sensitive actions.
   - Optional rate limits on sensitive endpoints.

Out of Scope (for this phase)
- SSO providers (Google, Microsoft, etc.).
- MFA/2FA enrollment and enforcement.
- Role management UI and policy editors.
- Fine-grained ABAC beyond current roles.

Deliverables (what will exist after implementation)
- New: `lib/api-auth.ts` (server-only guard utilities).
- Updated: `app/api/users/route.ts` and `app/api/users/reactivate/route.ts` to use the guard.
- Updated: `app/api/auth/session/route.ts` to production-only behavior.
- Deleted: `app/api/debug/*` routes and any debug pages.
- Optional (Phase 2): `audit_logs` table and minimal writer helper; rate limiting middleware for sensitive routes.

Phased Plan

Phase 1 — Agree on guard design and route list (current step)
- Confirm roles allowed for admin endpoints: ["admin"] or ["admin","owner"].
- Confirm we will accept both cookie sessions and Authorization: Bearer access tokens.
- Confirm standardized JSON error format.

Phase 2 — Implement guard utilities (no route changes yet)
- Add `lib/api-auth.ts` with typed return shapes.
- Unit test utility behavior with mocked requests.

Phase 3 — Wire guard into critical routes
- Update `/api/users` and `/api/users/reactivate`.
- Update `/api/auth/session` for production-only behavior.
- Ensure no service role import leaks into client components.

Phase 4 — Retire debug surfaces
- Remove `/api/debug/*` and any debug UIs.
- Document how to perform safe diagnostics via admin-only routes or DB scripts.

Phase 5 — Audit logging and rate limiting
- Add `audit_logs` table (user_id, route, method, status, ip, ua, at, metadata).
- Add simple rate limiting on sensitive routes (per user/IP).
- Provide runbook for incident triage and access reviews.

Acceptance Criteria
- All admin-only routes reject non-admins with 403; unauthenticated requests get 401.
- No debug routes remain in the deployed bundle.
- Service role usage exists only in server files after authorization.
- Session route returns only active profiles; inactive users get 403.
- Smoke tests pass:
  - Admin can list/create/reactivate users.
  - Non-admin/staff gets 403 on admin routes.
  - Anonymous gets 401 on protected routes.

Risks & Mitigations
- Risk: Removing debug endpoints breaks internal tooling.
  - Mitigation: Identify any internal dependencies; provide a private admin-only diagnostics page if needed.
- Risk: Role names/semantics differ across environments.
  - Mitigation: Make allowed roles configurable in the guard via a small constants module if necessary.
- Risk: Token vs cookie differences across clients.
  - Mitigation: Support both sources; document how to obtain and pass tokens for automation.

Test Plan (high level)
- Browser tests (signed-in admin/non-admin).
- API client tests with Bearer tokens.
- Negative tests: missing token, expired token, inactive profile, non-admin roles.

Open Questions (please confirm)
1) Should “owner” be treated as admin for API authorization? Default: yes (["admin","owner"]).
2) Do we need a minimal admin diagnostics page to replace debug endpoints, or remove entirely?
3) Any endpoints beyond `/api/users` and `/api/users/reactivate` that must be admin-only right now?
4) Do you want rate limiting in Phase 1 or Phase 5?

Next Step (after your confirmation)
- Implement Phase 2: add `lib/api-auth.ts` only (no route changes yet), followed by Phase 3 wiring.
