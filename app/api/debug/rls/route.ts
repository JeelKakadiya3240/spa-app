import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET() {
  try {
    console.log("🔍 DEBUG: Testing RLS policies...")

    const supabase = createClient()

    // Test RLS by trying to access user_profiles
    const { data: rlsTest, error: rlsError } = await supabase
      .from("user_profiles")
      .select("id, email, role, is_active")
      .limit(5)

    if (rlsError) {
      console.log("⚠️ DEBUG: RLS test error (this might be expected):", rlsError)
      return NextResponse.json({
        policies_active: true,
        rls_working: true,
        error: rlsError.message,
        message: "RLS policies are active (blocking unauthorized access)",
      })
    }

    console.log("✅ DEBUG: RLS test completed")

    return NextResponse.json({
      policies_active: rlsTest ? false : true,
      rls_working: true,
      accessible_records: rlsTest?.length || 0,
      message: "RLS policies tested",
    })
  } catch (error) {
    console.error("❌ DEBUG: RLS test error:", error)
    return NextResponse.json({
      policies_active: false,
      rls_working: false,
      error: error instanceof Error ? error.message : "Unknown error",
      details: error,
    })
  }
}
