import type { NextRequest } from "next/server"
import { createClient as createSupabaseClient, type User as SupabaseUser } from "@supabase/supabase-js"
import { createServerClient } from "@supabase/ssr"
import { createServiceRoleClient } from "@/lib/supabase/service-role"

type ApiAuthOk = {
  ok: true
  status: 200
  user: {
    id: string
    email?: string | null
    role: string
    is_active: boolean
  }
}

type ApiAuthError = {
  ok: false
  status: 401 | 403
  error: string
}

export type ApiAuthResult = ApiAuthOk | ApiAuthError

const ADMIN_ROLES = ["admin", "owner"] as const

function getBearerToken(request: NextRequest): string | null {
  const auth = request.headers.get("authorization") || request.headers.get("Authorization")
  if (!auth) return null
  const [scheme, token] = auth.split(" ")
  if (scheme?.toLowerCase() !== "bearer" || !token) return null
  return token.trim()
}

function createServerSupabaseForRequest(request: NextRequest) {
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      get(name: string) {
        return request.cookies.get(name)?.value
      },
      set() {
        // no-op in route handlers
      },
      remove() {
        // no-op in route handlers
      },
    },
  })
}

async function getUserFromBearer(token: string): Promise<SupabaseUser | null> {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return null
  return data.user
}

async function getUserFromCookies(request: NextRequest): Promise<SupabaseUser | null> {
  const supabase = createServerSupabaseForRequest(request)
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return null
  return data.user
}

/**
 * requireAuthApi
 * - Accepts either Authorization: Bearer <access_token> or cookie-based session
 * - Ensures the corresponding user_profiles row exists and is_active
 * - Returns standardized 401/403 errors
 */
export async function requireAuthApi(request: NextRequest): Promise<ApiAuthResult> {
  // 1) Identify caller (Bearer preferred, then cookie)
  const bearer = getBearerToken(request)
  let user: SupabaseUser | null = null

  if (bearer) {
    user = await getUserFromBearer(bearer)
  }
  if (!user) {
    user = await getUserFromCookies(request)
  }
  if (!user) {
    return { ok: false, status: 401, error: "Authentication required" }
  }

  // 2) Load profile server-side with service role (never exposed to clients)
  const service = createServiceRoleClient()
  const { data: profile, error: profileError } = await service
    .from("user_profiles")
    .select("id,email,role,is_active")
    .eq("id", user.id)
    .single()

  if (profileError || !profile) {
    return { ok: false, status: 403, error: "User profile not found" }
  }

  if (!profile.is_active) {
    return { ok: false, status: 403, error: "User account is inactive" }
  }

  return {
    ok: true,
    status: 200,
    user: {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      is_active: profile.is_active,
    },
  }
}

/**
 * requireRoleApi
 * - Wraps requireAuthApi and enforces allowed roles
 */
export async function requireRoleApi(request: NextRequest, allowedRoles: readonly string[]): Promise<ApiAuthResult> {
  const base = await requireAuthApi(request)
  if (!base.ok) return base

  if (!allowedRoles.includes(base.user.role)) {
    return { ok: false, status: 403, error: "Insufficient permissions" }
  }

  return base
}

/**
 * requireAdminApi
 * - Shortcut for admin-only routes
 */
export async function requireAdminApi(request: NextRequest): Promise<ApiAuthResult> {
  return requireRoleApi(request, ADMIN_ROLES)
}
