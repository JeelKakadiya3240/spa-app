import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    console.log("🔍 DEBUG: Starting authentication test for:", email)

    const supabase = createClient()

    // Step 1: Test Supabase auth
    console.log("🔍 DEBUG: Step 1 - Testing Supabase authentication...")
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email?.toLowerCase()?.trim() || "",
      password: password || "",
    })

    if (authError) {
      console.error("❌ DEBUG: Supabase auth failed:", authError)
      return NextResponse.json({
        success: false,
        step: "supabase_auth",
        error: authError.message,
        details: authError,
      })
    }

    if (!authData.user) {
      console.error("❌ DEBUG: No user returned from Supabase")
      return NextResponse.json({
        success: false,
        step: "supabase_auth",
        error: "No user returned from authentication",
      })
    }

    console.log("✅ DEBUG: Supabase auth successful, user ID:", authData.user.id)

    // Step 2: Check if user_profiles table exists
    console.log("🔍 DEBUG: Step 2 - Checking user_profiles table...")
    const { data: tableCheck, error: tableError } = await supabase.from("user_profiles").select("count(*)").limit(1)

    if (tableError) {
      console.error("❌ DEBUG: user_profiles table check failed:", tableError)
      return NextResponse.json({
        success: false,
        step: "table_check",
        error: "user_profiles table not accessible",
        details: tableError,
      })
    }

    console.log("✅ DEBUG: user_profiles table accessible")

    // Step 3: Look for user profile
    console.log("🔍 DEBUG: Step 3 - Looking up user profile...")
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single()

    if (profileError) {
      console.log("⚠️ DEBUG: Profile lookup error:", profileError)

      if (profileError.code === "PGRST116") {
        console.log("📝 DEBUG: Profile not found, attempting to create...")

        // Step 4: Try to create profile
        const { data: newProfile, error: createError } = await supabase
          .from("user_profiles")
          .insert({
            id: authData.user.id,
            email: email.toLowerCase().trim(),
            full_name: authData.user.email?.split("@")[0] || "User",
            role: "staff",
            is_active: true,
            view_all_locations: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single()

        if (createError) {
          console.error("❌ DEBUG: Profile creation failed:", createError)
          return NextResponse.json({
            success: false,
            step: "profile_creation",
            error: "Failed to create user profile",
            details: createError,
          })
        }

        console.log("✅ DEBUG: Profile created successfully")
        return NextResponse.json({
          success: true,
          step: "profile_created",
          user: authData.user,
          profile: newProfile,
          message: "Authentication successful - profile created",
        })
      } else {
        return NextResponse.json({
          success: false,
          step: "profile_lookup",
          error: "Database error during profile lookup",
          details: profileError,
        })
      }
    }

    if (!profile.is_active) {
      console.log("⚠️ DEBUG: Profile found but inactive")
      return NextResponse.json({
        success: false,
        step: "profile_validation",
        error: "User account is inactive",
        profile: profile,
      })
    }

    console.log("✅ DEBUG: Authentication test completed successfully")
    return NextResponse.json({
      success: true,
      step: "complete",
      user: authData.user,
      profile: profile,
      message: "Authentication test successful",
    })
  } catch (error) {
    console.error("❌ DEBUG: Unexpected error:", error)
    return NextResponse.json({
      success: false,
      step: "unexpected_error",
      error: error instanceof Error ? error.message : "Unknown error",
      details: error,
    })
  }
}
