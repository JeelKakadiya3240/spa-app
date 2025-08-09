import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    console.log("🔐 API: Attempting login for:", email)

    const supabase = createClient()

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password,
    })

    if (authError) {
      console.error("❌ API: Auth error:", authError)
      return NextResponse.json({ error: authError.message }, { status: 401 })
    }

    if (!authData.user) {
      console.error("❌ API: No user returned")
      return NextResponse.json({ error: "Authentication failed" }, { status: 401 })
    }

    console.log("✅ API: Authentication successful for user:", authData.user.id)

    // Try to get user profile (optional)
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .eq("is_active", true)
      .single()

    if (profileError) {
      console.warn("⚠️ API: Profile fetch error:", profileError.message)
      // Don't fail the login if profile doesn't exist
    }

    console.log("✅ API: Login successful")

    return NextResponse.json({
      success: true,
      user: authData.user,
      profile: profile || null,
      session: authData.session,
    })
  } catch (error) {
    console.error("❌ API: Unexpected login error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
