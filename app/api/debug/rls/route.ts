import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 Testing RLS policies...")

    const supabaseAdmin = createServiceRoleClient()

    const results: any = {
      timestamp: new Date().toISOString(),
      tests: {},
      policies_active: false,
    }

    // Test 1: Check if RLS is enabled
    try {
      const { data, error } = await supabaseAdmin
        .from("pg_class")
        .select("relname, relrowsecurity")
        .eq("relname", "user_profiles")
        .eq("relnamespace", "(SELECT oid FROM pg_namespace WHERE nspname = 'public')")

      results.tests.rls_enabled = {
        status: error ? "failed" : "success",
        error: error?.message,
        enabled: data && data.length > 0 ? data[0].relrowsecurity : false,
        message: error
          ? `RLS check failed: ${error.message}`
          : data && data.length > 0 && data[0].relrowsecurity
            ? "RLS is enabled"
            : "RLS is disabled",
      }
    } catch (error) {
      results.tests.rls_enabled = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        message: "RLS status check failed",
      }
    }

    // Test 2: List current policies
    try {
      const { data, error } = await supabaseAdmin
        .from("pg_policies")
        .select("policyname, cmd, qual, with_check")
        .eq("schemaname", "public")
        .eq("tablename", "user_profiles")

      results.tests.policy_list = {
        status: error ? "failed" : "success",
        error: error?.message,
        policies: data || [],
        count: data?.length || 0,
        message: error ? `Policy list failed: ${error.message}` : `Found ${data?.length || 0} policies`,
      }
    } catch (error) {
      results.tests.policy_list = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Policy listing failed",
      }
    }

    // Test 3: Check for recursive policies
    try {
      const policies = results.tests.policy_list?.policies || []
      const recursivePatterns = ["user_profiles", "is_admin_user", "is_staff_user"]

      const potentiallyRecursive = policies.filter((policy: any) => {
        const qual = policy.qual || ""
        const withCheck = policy.with_check || ""
        return recursivePatterns.some((pattern) => qual.includes(pattern) || withCheck.includes(pattern))
      })

      results.tests.recursion_check = {
        status: "success",
        potentially_recursive: potentiallyRecursive,
        count: potentiallyRecursive.length,
        message:
          potentiallyRecursive.length > 0
            ? `Found ${potentiallyRecursive.length} potentially recursive policies`
            : "No obviously recursive policies found",
      }
    } catch (error) {
      results.tests.recursion_check = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Recursion check failed",
      }
    }

    // Overall assessment
    const rlsEnabled = results.tests.rls_enabled?.enabled
    const hasPolicies = (results.tests.policy_list?.count || 0) > 0
    const hasRecursive = (results.tests.recursion_check?.count || 0) > 0

    results.policies_active = rlsEnabled && hasPolicies && !hasRecursive
    results.assessment = {
      rls_enabled: rlsEnabled,
      has_policies: hasPolicies,
      potentially_recursive: hasRecursive,
      overall_status: results.policies_active ? "active" : "needs_attention",
      recommendation: !rlsEnabled
        ? "Enable RLS"
        : !hasPolicies
          ? "Create RLS policies"
          : hasRecursive
            ? "Fix recursive policies"
            : "RLS is working correctly",
    }

    console.log("✅ RLS test completed")

    return NextResponse.json({
      success: true,
      policies_active: results.policies_active,
      ...results,
    })
  } catch (error) {
    console.error("❌ RLS test error:", error)
    return NextResponse.json(
      {
        success: false,
        policies_active: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
