import type { NextRequest } from "next/server"
import { createClient as createSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server"

/**
 * Centralized API auth and authorization helpers.
 * - Supports cookie-based sessions (first-party web) and Bearer tokens (CLI/automation).
 * - Uses service role only on the server to fetch user_profiles after auth.
 * - Standardizes 401 (unauthenticated) and 403 (forbidden).
 */

export type TokenSource = "cookie" | "bearer"

type AuthOk = {
  ok: true
  status: 200
  userId: string
  tokenSource: TokenSource
  profile: {
    id: string
    email: string
    role: string
    is_active: boolean
  }
}

type AuthErr = {
  ok: false
  status: 401 | 403
  error: string
}

export type ApiAuthResult = AuthOk | AuthErr

const ADMIN_ROLES = ["admin", "owner"]

/**
  Try to authenticate the request using:
  1) Authorization: Bearer <access_token>
  2) Cookie-based session (Supabase SSR cookies)
*/
async function authenticate(
  request: Request | NextRequest,
): Promise<{ userId: string; tokenSource: TokenSource } | AuthErr> {
  const supabase = createSupabaseClient()

  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization")
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length).trim()
    if (!token) {
      return { ok: false, status: 401, error: "Invalid authorization token" }
    }
    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data?.user?.id) {
      return { ok: false, status: 401, error: "Invalid or expired token" }
    }
    return { userId: data.user.id, tokenSource: "bearer" }
  }

  // Cookie session fallback
  const { data: userData, error } = await supabase.auth.getUser()
  if (error || !userData?.user?.id) {
    return { ok: false, status: 401, error: "Authentication required" }
  }
  return { userId: userData.user.id, tokenSource: "cookie" }
}

async function loadActiveProfile(userId: string) {
  const service = createServiceRoleClient()
  const { data, error } = await service
    .from("user_profiles")
    .select("id, email, role, is_active")
    .eq("id", userId)
    .single()

  if (error || !data) return null
  return data
}

/**
 * Must be authenticated and active.
 */
export async function requireAuthApi(request: Request | NextRequest): Promise<ApiAuthResult> {
  const auth = await authenticate(request)
  if ("ok" in auth && auth.ok === false) return auth

  const profile = await loadActiveProfile(auth.userId)
  if (!profile) {
    return { ok: false, status: 403, error: "User profile not found" }
  }
  if (!profile.is_active) {
    return { ok: false, status: 403, error: "User is inactive" }
  }

  return {
    ok: true,
    status: 200,
    userId: auth.userId,
    tokenSource: auth.tokenSource,
    profile,
  }
}

/**
 * Must be authenticated, active, and have one of the allowed roles.
 */
export async function requireRoleApi(request: Request | NextRequest, roles: string[]): Promise<ApiAuthResult> {
  const base = await requireAuthApi(request)
  if (!base.ok) return base
  if (!roles.includes(base.profile.role)) {
    return { ok: false, status: 403, error: "Insufficient permissions" }
  }
  return base
}

/**
 * Admin-only shortcut. Admin roles: ["admin", "owner"].
 */
export async function requireAdminApi(request: Request | NextRequest): Promise<ApiAuthResult> {
  return requireRoleApi(request, ADMIN_ROLES)
}
