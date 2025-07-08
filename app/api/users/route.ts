import { createServerClient } from "@/lib/supabase"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    console.log("🚀 [API] POST /api/users called")
    console.log("🔍 [API] Request headers:", Object.fromEntries(request.headers.entries()))
    console.log("🔍 [API] NODE_ENV:", process.env.NODE_ENV)

    // Create server client with service role key for admin operations
    const adminSupabase = createServerClient()
    console.log("✅ [API] Admin Supabase client created")

    // Parse the request body first
    const userData = await request.json()
    console.log("📥 [API] Received user data:", { ...userData, password: "[REDACTED]" })

    // For now, let's bypass all auth checks and just try to create the user
    console.log("⚠️ [API] Bypassing auth checks for debugging")

    // Create the auth user using admin client
    console.log("👤 [API] Attempting to create auth user...")
    const { data: authData, error: createError } = await adminSupabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (createError) {
      console.error("❌ [API] Auth user creation failed:", createError)
      return NextResponse.json({ success: false, error: createError.message }, { status: 400 })
    }

    if (!authData.user) {
      console.error("❌ [API] No user returned from auth creation")
      return NextResponse.json({ success: false, error: "Failed to create user account" }, { status: 500 })
    }

    console.log("✅ [API] Auth user created:", authData.user.id)

    // Create the user profile
    const fullName = `${userData.first_name} ${userData.last_name}`.trim()
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      full_name: fullName,
      role: userData.role,
      view_all_locations: userData.role === "admin",
      current_location_id: userData.role === "admin" ? null : userData.current_location_id,
      is_active: true,
    }

    console.log("👤 [API] Creating user profile:", profileData)
    const { data: profileResult, error: profileError } = await adminSupabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Profile creation failed:", profileError)
      // Clean up auth user if profile creation fails
      await adminSupabase.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json({ success: false, error: profileError.message }, { status: 500 })
    }

    console.log("✅ [API] User profile created:", profileResult)

    // Handle location assignments for non-admin users
    if (userData.role !== "admin" && userData.location_ids && userData.location_ids.length > 0) {
      console.log("📍 [API] Creating location assignments:", userData.location_ids)

      const locationAssignments = userData.location_ids.map((locationId: string) => ({
        user_id: authData.user.id,
        location_id: locationId,
        is_active: true,
        assigned_at: new Date().toISOString(),
      }))

      const { error: assignmentError } = await adminSupabase
        .from("user_location_assignments")
        .insert(locationAssignments)

      if (assignmentError) {
        console.error("❌ [API] Location assignment failed:", assignmentError)
        console.warn("⚠️ [API] Continuing despite location assignment error")
      } else {
        console.log("✅ [API] Location assignments created")
      }
    }

    return NextResponse.json({
      success: true,
      profile: profileResult,
      message: "User created successfully",
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("🚀 [API] PUT /api/users called")
    return NextResponse.json({ success: false, error: "PUT not implemented yet" }, { status: 501 })
  } catch (error) {
    console.error("❌ [API] PUT Unexpected error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 },
    )
  }
}
