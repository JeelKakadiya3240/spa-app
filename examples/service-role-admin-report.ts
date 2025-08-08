// Server-only example: Admin analytics using the service role (bypass RLS)
// When to use: cross-tenant reports, admin-only exports, system maintenance.
// NEVER send service role key to the client — this runs on the server only.

import { NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

// Example authorization guard: verify admin via bearer token on the request.
// In your app, you likely already have a helper. This is just illustrative.
async function verifyAdmin(request: Request) {
  const auth = request.headers.get("authorization")
  if (!auth?.startsWith("Bearer ")) return { ok: false, error: "Missing token" }
  const token = auth.slice("Bearer ".length)

  // Use an anon client with the bearer token to read the user's profile via RLS.
  // This avoids using service role for verifying identity/role itself.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  const supabase = (await import("@supabase/supabase-js")).createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: authUser } = await supabase.auth.getUser()
  if (!authUser?.user) return { ok: false, error: "Invalid token" }

  const { data: profile, error } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", authUser.user.id)
    .single()

  if (error || !profile || profile.role !== "admin") {
    return { ok: false, error: "Admin access required" }
  }
  return { ok: true, userId: authUser.user.id }
}

// Illustrative handler-style function (not a real route since it's under /examples).
export async function getAdminKpisExample(request: Request) {
  // 1) Verify caller is admin (with anon client + RLS)
  const admin = await verifyAdmin(request)
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: 403 })
  }

  // 2) Use service role for privileged aggregation across all tenants
  const sr = createServiceRoleClient()
  // Example: compute total clients and monthly new clients (bypassing RLS)
  const { data: totalClients, error: totalErr } = await sr.from("client_profiles").select("id", { count: "exact", head: true })
  if (totalErr) return NextResponse.json({ error: totalErr.message }, { status: 500 })

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const { data: newClients, error: newErr } = await sr
    .from("client_profiles")
    .select("id", { count: "exact", head: true })
  // Supabase PostgREST filtering by timestamp requires a filter; shown as example:
    .gte?.("created_at", startOfMonth.toISOString() as any)

  if (newErr) return NextResponse.json({ error: newErr.message }, { status: 500 })

  return NextResponse.json({
    kpis: {
      totalClients: totalClients?.length ?? 0, // count is available via count: "exact" + head:true; adjust as needed
      newThisMonth: newClients?.length ?? 0,
    },
  })
}

// Notes:
// - Validate authorization first, then use the service role only after ensuring the request is allowed [^2][^3].
// - Treat inputs as hostile and validate data types on server actions/handlers [^1].
// - Consider Origin/Host checks and default POST-only invocation for server actions regarding CSRF [^1].
