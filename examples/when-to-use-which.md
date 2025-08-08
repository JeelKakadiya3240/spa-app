// Quick reference: Which client to use?

// Use createServiceRoleClient() [server-only]:
// - Admin-only analytics across all users/locations (cross-tenant aggregations).
// - Back-office operations: provisioning users, bulk updates, migrations, maintenance.
// - System tasks (cron jobs, webhooks) that must bypass RLS.
// - After you’ve verified the caller is authorized (e.g., is an admin) [^2][^3].
// - Validate all inputs in Server Actions/Route Handlers [^1].

// Use createClient()/getSupabaseClient() (anon key, with user's token if needed):
// - Client components that fetch the current user’s data with RLS.
// - Server code that should obey RLS on behalf of the user (attach the user’s Bearer token).
// - Public/non-sensitive reads allowed by your policies.

// Security tips:
// - Treat Server Action/Route Handler inputs as hostile; validate and authorize [^1][^2][^3].
// - Route Handlers are public API endpoints; always verify session/role [^2][^3].
// - Avoid CSRF on custom routes; Server Actions do Origin/Host checks and use POST by default [^1].
// - Never send the service role key to the client.
