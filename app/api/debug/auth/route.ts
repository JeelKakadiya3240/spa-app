import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    console.log("🔍 Testing authentication system...")

    const supabase = createClient()

    const results: any = {
      timestamp: new Date().toISOString(),
      email: email,
      tests: {},
      success: false,
    }

    // Test 1: Supabase auth
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email?.toLowerCase()?.trim() || "",
        password: password || "",
      })

      results.tests.supabase_auth = {
        status: error ? "failed" : "success",
        error: error?.message,
        user_id: data?.user?.id,
        message: error ? `Auth failed: ${error.message}` : "Supabase auth successful",
      }

      // If auth successful, test profile lookup
      if (data?.user?.id) {
        try {
          const { data: profile, error: profileError } = await supabase
            .from("user_profiles")
            .select("*")
            .eq("id", data.user.id)
            .single()

          results.tests.profile_lookup = {
            status: profileError ? "failed" : "success",
            error: profileError?.message,
            error_code: profileError?.code,
            profile_found: !!profile,
            profile: profile,
            message: profileError
              ? `Profile lookup failed: ${profileError.message}`
              : profile
                ? "Profile found successfully"
                : "Profile not found",
          }
        } catch (error) {
          results.tests.profile_lookup = {
            status: "failed",
            error: error instanceof Error ? error.message : "Unknown error",
            message: "Profile lookup error",
          }
        }

        // Sign out after test
        try {
          await supabase.auth.signOut()
        } catch (e) {
          // Ignore signout errors in test
        }
      }
    } catch (error) {
      results.tests.supabase_auth = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Authentication test failed",
      }
    }

    // Overall assessment
    const authWorking = results.tests.supabase_auth?.status === "success"
    const profileWorking = results.tests.profile_lookup?.status === "success"

    results.success = authWorking && profileWorking
    results.assessment = {
      auth_working: authWorking,
      profile_working: profileWorking,
      overall_status: results.success ? "working" : "failed",
      recommendation: !authWorking
        ? "Check Supabase auth configuration"
        : !profileWorking
          ? "Fix profile lookup (likely RLS issue)"
          : "Authentication system is working",
    }

    console.log("✅ Auth test completed")

    return NextResponse.json({
      success: results.success,
      ...results,
    })
  } catch (error) {
    console.error("❌ Auth test error:", error)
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
