import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email || typeof email !== "string") {
      return NextResponse.json({ success: false, error: "Email is required" })
    }

    const normalizedEmail = email.toLowerCase().trim()
    const supabase = createClient()

    console.log("🔍 [DEBUG API] Looking up user profile for:", normalizedEmail)

    // First, check if user exists in auth.users
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers()

    if (authError) {
      console.error("❌ [DEBUG API] Auth users error:", authError)
      return NextResponse.json({
        success: false,
        error: "Failed to check auth users",
        details: authError,
      })
    }

    const authUser = authUsers.users.find((u) => u.email?.toLowerCase() === normalizedEmail)
    console.log("🔍 [DEBUG API] Auth user found:", !!authUser, authUser?.id)

    // Check user_profiles table
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("email", normalizedEmail)
      .single()

    console.log("🔍 [DEBUG API] Profile lookup result:", { profile: !!profile, error: profileError })

    if (profileError && profileError.code !== "PGRST116") {
      return NextResponse.json({
        success: false,
        error: "Database error",
        details: profileError,
      })
    }

    // Also check by user ID if auth user exists
    let profileById = null
    if (authUser) {
      const { data: profileByIdData, error: profileByIdError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", authUser.id)
        .single()

      profileById = profileByIdData
      console.log("🔍 [DEBUG API] Profile by ID lookup:", { profile: !!profileById, error: profileByIdError })
    }

    return NextResponse.json({
      success: true,
      data: {
        authUser: authUser
          ? {
              id: authUser.id,
              email: authUser.email,
              created_at: authUser.created_at,
              email_confirmed_at: authUser.email_confirmed_at,
            }
          : null,
        profileByEmail: profile,
        profileById: profileById,
        emailMatch: !!profile,
        idMatch: !!profileById,
        bothExist: !!authUser && (!!profile || !!profileById),
      },
    })
  } catch (error) {
    console.error("❌ [DEBUG API] Unexpected error:", error)
    return NextResponse.json({
      success: false,
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
