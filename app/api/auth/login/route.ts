import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email: emailRaw, password: passwordRaw } = body

    // Safely validate email
    if (!emailRaw || typeof emailRaw !== "string") {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const email = emailRaw.trim()
    if (!email) {
      return NextResponse.json({ error: "Email cannot be empty" }, { status: 400 })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 })
    }

    // Safely validate password
    if (!passwordRaw || typeof passwordRaw !== "string") {
      return NextResponse.json({ error: "Password is required" }, { status: 400 })
    }

    const password = passwordRaw.trim()
    if (!password) {
      return NextResponse.json({ error: "Password cannot be empty" }, { status: 400 })
    }

    console.log("🔐 API: Attempting login for:", email)

    const supabase = createClient()
    const normalizedEmail = email.toLowerCase()

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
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

    // Try to get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single()

    if (profileError) {
      console.warn("⚠️ API: Profile fetch error:", profileError.message)

      // If profile doesn't exist, try to create one
      if (profileError.code === "PGRST116") {
        console.log("📝 API: Creating user profile...")

        const { data: newProfile, error: createError } = await supabase
          .from("user_profiles")
          .insert({
            id: authData.user.id,
            email: normalizedEmail,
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
          console.error("❌ API: Failed to create profile:", createError)
          return NextResponse.json(
            {
              error: "Failed to create user profile",
              details: createError,
            },
            { status: 500 },
          )
        }

        console.log("✅ API: Profile created successfully")

        return NextResponse.json({
          success: true,
          user: authData.user,
          profile: newProfile,
          session: authData.session,
        })
      }
    }

    if (profile && !profile.is_active) {
      console.error("❌ API: User profile is inactive")
      return NextResponse.json(
        {
          error: "User account is inactive",
        },
        { status: 403 },
      )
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
