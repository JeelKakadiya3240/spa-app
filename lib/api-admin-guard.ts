import "server-only"
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js"

type GuardOk = { ok: true; status: 200; userId: string }
type GuardErr = { ok: false; status: 401 | 403; error: string }
export type AdminGuardResult = GuardOk | GuardErr

function getBearerToken(request: Request): string | null {
  const auth = request.headers.get("authorization") || request.headers.get("Authorization")
  if (!auth) return null
  const [scheme, token] = auth.split(" ")
  if (scheme?.toLowerCase() !== "bearer" || !token) return null
  return token
}

async function getUserFromBearer(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    return { user: null, error: "Supabase environment not configured" }
  }
  // Create a short-lived client that uses the provided user access token
  const supabase = createSupabaseClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) return { user: null, error: error?.message || "Invalid or expired token" }
  return { user: data.user, error: null, supabase }
}

async function getUserFromCookies(createServerClient: () => SupabaseClient) {
  try {
    const supabase = createServerClient()
    const { data, error } = await supabase.auth.getUser()
    if (error || !data?.user) return { user: null, error: error?.message || "No session" }
    return { user: data.user, error: null, supabase }
  } catch (e) {
    return { user: null, error: e instanceof Error ? e.message : "Unknown error" }
  }
}

async function isAdmin(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase.from("user_profiles").select("role").eq("id", userId).single()
  if (error) return false
  return (data?.role || "").toLowerCase() === "admin"
}

/**
 * requireAdminApi
 * - Accepts either:
 *   - Authorization: Bearer <Supabase access token>, OR
 *   - Cookie-based session via your project's createClient helper (imported at call site)
 * - Returns { ok: true, userId } if role === 'admin', otherwise 401/403
 */
export async function requireAdminApi(
  request: Request,
  opts?: {
    // Optional: pass a function that returns your server Supabase client for cookie-based auth fallback
    createServerClient?: () => SupabaseClient
  },
): Promise<AdminGuardResult> {
  // 1) Try Bearer token
  const token = getBearerToken(request)
  if (token) {
    const { user, error, supabase } = await getUserFromBearer(token)
    if (!user || !supabase) return { ok: false, status: 401, error: error || "Unauthorized" }
    const admin = await isAdmin(supabase, user.id)
    if (!admin) return { ok: false, status: 403, error: "Forbidden: admin role required" }
    return { ok: true, status: 200, userId: user.id }
  }

  // 2) Fallback: cookie session (requires caller to pass your server client factory)
  if (opts?.createServerClient) {
    const { user, error, supabase } = await getUserFromCookies(opts.createServerClient)
    if (!user || !supabase) return { ok: false, status: 401, error: error || "Unauthorized" }
    const admin = await isAdmin(supabase, user.id)
    if (!admin) return { ok: false, status: 403, error: "Forbidden: admin role required" }
    return { ok: true, status: 200, userId: user.id }
  }

  return { ok: false, status: 401, error: "Unauthorized" }
}
