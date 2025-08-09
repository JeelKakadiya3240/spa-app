# Authentication and Authorization Roadmap (No Code Changes Yet)

Objective
- Make auth production-ready with centralized authorization, minimal attack surface, and strong operational safeguards.
- Remove debug surfaces and ensure all privileged actions go through server-only, role-checked paths.

Scope (What we will implement)
1) Centralized API guard utilities
   - requireAuthApi: validates a signed-in user (cookie session or Authorization: Bearer token), ensures user profile exists and is active.
   - requireRoleApi: enforces a set of allowed roles.
   - requireAdminApi: shorthand for admin (and optionally owner) only.

2) Wire guards into sensitive routes
   - app/api/users/route.ts (GET, POST, etc.): admin-only.
   - app/api/users/reactivate/route.ts: admin-only.
   - app/api/auth/session/route.ts: return only active profiles; standardized 401/403 semantics.

3) Remove debug/diagnostic endpoints from production
   - app/api/debug/* and app/api/diagnose/* will be deleted after guard testing.
   - Any remaining “test-only” pages routed out of production or moved behind admin-only UI.

4) Add operational controls
   - Audit logs: record who called privileged endpoints, when, from where, and the outcome.
   - Optional rate limiting: per user and per IP for sensitive endpoints (admin-only first).
   - Step-up auth: require recent authentication for destructive admin actions (e.g., deleting users).

Key Decisions Needed (Please confirm)
- Roles that count as admin:
  - Option A: ["admin"] only
  - Option B (recommended if applicable): ["admin", "owner"]
- Accepted auth sources for APIs:
  - Cookies (browser sessions): YES
  - Authorization: Bearer <access_token> (for scripts/tools): YES
- Admin account security posture:
  - Enforce MFA for admins: YES
  - Shorter session lifetimes and idle timeouts for admins: YES
  - Step-up auth for destructive actions: YES
- Diagnostics:
  - Remove all debug/diagnostics from production environments entirely: YES

Phased Plan

Phase 1 — Guard utility only (no route changes)
- Create lib/api-auth.ts with:
  - requireAuthApi
  - requireRoleApi
  - requireAdminApi
- Export types used by routes for consistent 401/403 responses.

Phase 2 — Wire into critical routes
- Update:
  - app/api/users/route.ts
  - app/api/users/reactivate/route.ts
  - app/api/auth/session/route.ts
- Keep behavior identical except for standardized auth errors and “active profile only.”

Phase 3 — Remove debug endpoints
- Delete:
  - app/api/debug/treatments/route.ts
  - app/api/debug/database/route.ts
  - app/api/debug/auth/route.ts
  - app/api/debug/environment/route.ts
  - app/api/debug/rls/route.ts
  - app/api/diagnose/* (if any)
- Verify no UI depends on these routes.

Phase 4 — Audit logging (server-only)
- Create audit_logs table and a minimal server-only writer.
- Log: route, userId, roles, IP, userAgent, timestamp, action, status, error (if any), metadata.
- Add logging to admin-only routes.

Phase 5 — Rate limiting (optional, recommended)
- Add lightweight limiter to admin routes:
  - Per user: e.g., 30/min per endpoint
  - Per IP: e.g., 60/min per endpoint
- Return 429 with standard JSON payload when exceeded.

Testing Plan

Unit-level
- requireAuthApi returns:
  - 401 for unauthenticated cookie sessions and invalid/missing Bearer tokens.
  - 403 for inactive users or disallowed roles.
  - 200 + profile for valid users.
- requireRoleApi enforces role arrays.
- requireAdminApi accepts only the decided admin roles.

Route-level
- /api/users (admin-only)
  - Authenticated admin gets 200 with expected payload.
  - Authenticated staff gets 403.
  - Unauthenticated gets 401.
- /api/auth/session
  - Returns minimal user profile with is_active === true.
  - Inactive users get 403.

Operational tests
- Audit logs are created for admin calls.
- Rate limiting returns 429 with standard JSON once thresholds are crossed.

Security Controls Checklist

Cookies
- HttpOnly, Secure, SameSite=strict or lax (depending on cross-site needs).
- No tokens stored in localStorage/sessionStorage.

Bearer tokens (for scripts/tools)
- Short TTL, rotated frequently.
- Never logged; only provided out-of-band to admin scripts.
- Validate on server; never exposed to client-side code.

Server-only practices
- Service role key ONLY on server; never import in client code.
- All privileged operations via API routes or server actions with guard.

Acceptance Criteria (Definition of Done)
- All sensitive routes use the guard and return standardized 401/403.
- No debug endpoints exist in production builds.
- Admin-only behavior confirmed by tests (admin access allowed, staff forbidden).
- Audit logs created for admin route calls.
- Optional: rate limiting enabled on admin routes.

Risks and Mitigations
- Risk: Removing debug routes breaks existing UI flows.
  - Mitigation: Confirm no UI depends on debug routes before deletion.
- Risk: Token storage in client-side code.
  - Mitigation: Use cookies for browser sessions; reserve Bearer tokens for scripts/services.
- Risk: Overly strict SameSite blocks SSO or cross-site flows.
  - Mitigation: Validate flows in staging; adjust SameSite to “lax” if needed.

What I need from you to proceed
1) Pick admin roles: ["admin"] or ["admin", "owner"].
2) Confirm we support both cookies (browser) and Bearer tokens (tools).
3) Confirm MFA, step-up auth, and shorter admin session lifetime.
4) Confirm removing diagnostics from production entirely.

Once you confirm, I’ll implement Phase 1 (guard utility only) and report back before wiring routes.
