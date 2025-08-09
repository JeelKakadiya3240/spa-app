import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"
import { createServiceRoleClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    console.log("🔍 DEBUG: Testing user profile lookup for:", email)

    // Use service role client to bypass RLS for debugging
    const supabaseAdmin = createServiceRoleClient()
    const supabase = createClient()

    const results: any = {
      timestamp: new Date().toISOString(),
      email: email,
      tests: {},
    }

    // Test 1: Check if user exists in auth.users (using admin client)
    try {
      const { data: authUsers, error: authError } = await supabaseAdmin
        .from("auth.users")
        .select("id, email, created_at")
        .eq("email", email.toLowerCase())

      results.tests.auth_user_lookup = {
        status: authError ? "failed" : "success",
        error: authError?.message,
        found: authUsers?.length || 0,
        users: authUsers?.map((u) => ({ id: u.id, email: u.email, created_at: u.created_at })),
      }
    } catch (error) {
      results.tests.auth_user_lookup = {
        status: "failed",
        error: "Cannot access auth.users table directly",
      }
    }

    // Test 2: Check user_profiles table (using admin client to bypass RLS)
    try {
      const { data: profiles, error: profileError } = await supabaseAdmin
        .from("user_profiles")
        .select("*")
        .eq("email", email.toLowerCase())

      results.tests.user_profiles_admin = {
        status: profileError ? "failed" : "success",
        error: profileError?.message,
        found: profiles?.length || 0,
        profiles: profiles,
      }
    } catch (error) {
      results.tests.user_profiles_admin = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }

    // Test 3: Check user_profiles with regular client (will hit RLS)
    try {
      const { data: profiles, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("email", email.toLowerCase())

      results.tests.user_profiles_rls = {
        status: profileError ? "failed" : "success",
        error: profileError?.message,
        error_code: profileError?.code,
        found: profiles?.length || 0,
        profiles: profiles,
      }
    } catch (error) {
      results.tests.user_profiles_rls = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }

    // Test 4: Check RLS policies
    try {
      const { data: policies, error: policyError } = await supabaseAdmin
        .from("pg_policies")
        .select("policyname, tablename, cmd, qual, with_check")
        .eq("schemaname", "public")
        .eq("tablename", "user_profiles")

      results.tests.rls_policies = {
        status: policyError ? "failed" : "success",
        error: policyError?.message,
        policies: policies,
      }
    } catch (error) {
      results.tests.rls_policies = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }

    // Overall assessment
    const hasAuthUser = results.tests.auth_user_lookup?.found > 0
    const hasProfile = results.tests.user_profiles_admin?.found > 0
    const rlsBlocking = results.tests.user_profiles_rls?.status === "failed"

    results.assessment = {
      user_exists_in_auth: hasAuthUser,
      profile_exists: hasProfile,
      rls_blocking_access: rlsBlocking,
      recommendation: rlsBlocking
        ? "Fix RLS policies - infinite recursion detected"
        : !hasProfile
          ? "Create user profile"
          : "Authentication should work",
    }

    console.log("✅ DEBUG: User profile test completed")

    return NextResponse.json({
      success: true,
      ...results,
    })
  } catch (error) {
    console.error("❌ DEBUG: User profile test error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
