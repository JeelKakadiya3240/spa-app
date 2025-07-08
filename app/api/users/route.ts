import { createServerClient } from "@/lib/supabase"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    console.log("🚀 [API] POST /api/users called")

    // Use server client with service role key for admin operations
    const supabase = createServerClient()

    // Get the current user to verify admin permissions (using regular client)
    const { createClient } = await import("@/lib/supabase")
    const regularSupabase = createClient()

    const {
      data: { user: currentUser },
      error: authError,
    } = await regularSupabase.auth.getUser()

    if (authError || !currentUser) {
      console.error("❌ [API] Authentication error:", authError)
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    // Check if current user is an admin using server client
    const { data: currentProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single()

    if (profileError || !currentProfile) {
      console.error("❌ [API] Profile fetch error:", profileError)
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    if (currentProfile.role !== "admin") {
      console.error("❌ [API] Permission denied - not an admin")
      return NextResponse.json({ success: false, error: "Admin permission required" }, { status: 403 })
    }

    // Parse the request body
    const userData = await request.json()
    console.log("📥 [API] Received user data:", { ...userData, password: "[REDACTED]" })

    // Create the auth user using server client with admin privileges
    const { data: authData, error: createError } = await supabase.auth.admin.createUser({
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
    const { data: profileResult, error: profileError2 } = await supabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    if (profileError2) {
      console.error("❌ [API] Profile creation failed:", profileError2)
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json({ success: false, error: profileError2.message }, { status: 500 })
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

      const { error: assignmentError } = await supabase.from("user_location_assignments").insert(locationAssignments)

      if (assignmentError) {
        console.error("❌ [API] Location assignment failed:", assignmentError)
        // Don't fail the entire operation for location assignment errors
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

export async function PUT(request: Request) {
  try {
    console.log("🚀 [API] PUT /api/users called")

    // Use server client with service role key for admin operations
    const supabase = createServerClient()

    // Get the current user to verify admin permissions (using regular client)
    const { createClient } = await import("@/lib/supabase")
    const regularSupabase = createClient()

    const {
      data: { user: currentUser },
      error: authError,
    } = await regularSupabase.auth.getUser()

    if (authError || !currentUser) {
      console.error("❌ [API] Authentication error:", authError)
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    // Check if current user is an admin using server client
    const { data: currentProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single()

    if (profileError || !currentProfile) {
      console.error("❌ [API] Profile fetch error:", profileError)
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    if (currentProfile.role !== "admin") {
      console.error("❌ [API] Permission denied - not an admin")
      return NextResponse.json({ success: false, error: "Admin permission required" }, { status: 403 })
    }

    // Parse the request body
    const { userId, updateData } = await request.json()
    console.log("📥 [API] Received update data for user:", userId, updateData)

    if (!userId) {
      return NextResponse.json({ success: false, error: "User ID is required" }, { status: 400 })
    }

    // Build the update object
    const profileUpdate: any = {}

    if (updateData.first_name !== undefined) {
      profileUpdate.first_name = updateData.first_name
    }
    if (updateData.last_name !== undefined) {
      profileUpdate.last_name = updateData.last_name
    }
    if (updateData.first_name !== undefined || updateData.last_name !== undefined) {
      // Reconstruct full_name if either first or last name is being updated
      const { data: currentUserData } = await supabase
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", userId)
        .single()

      const firstName = updateData.first_name !== undefined ? updateData.first_name : currentUserData?.first_name || ""

      const lastName = updateData.last_name !== undefined ? updateData.last_name : currentUserData?.last_name || ""

      profileUpdate.full_name = `${firstName} ${lastName}`.trim()
    }
    if (updateData.role !== undefined) {
      profileUpdate.role = updateData.role
    }
    if (updateData.view_all_locations !== undefined) {
      profileUpdate.view_all_locations = updateData.view_all_locations
    }
    if (updateData.current_location_id !== undefined) {
      profileUpdate.current_location_id = updateData.current_location_id
    }
    if (updateData.is_active !== undefined) {
      profileUpdate.is_active = updateData.is_active
    }

    console.log("👤 [API] Updating user profile with:", profileUpdate)

    // Update the user profile using server client
    const { data: updatedProfile, error: updateError } = await supabase
      .from("user_profiles")
      .update(profileUpdate)
      .eq("id", userId)
      .select()
      .single()

    if (updateError) {
      console.error("❌ [API] Profile update failed:", updateError)
      return NextResponse.json({ success: false, error: updateError.message }, { status: 500 })
    }

    console.log("✅ [API] User profile updated:", updatedProfile)

    // Handle location assignments if provided
    if (updateData.location_ids !== undefined) {
      console.log("📍 [API] Updating location assignments:", updateData.location_ids)

      // First, deactivate all existing assignments
      const { error: deactivateError } = await supabase
        .from("user_location_assignments")
        .update({
          is_active: false,
          assigned_until: new Date().toISOString(),
        })
        .eq("user_id", userId)

      if (deactivateError) {
        console.error("❌ [API] Failed to deactivate existing assignments:", deactivateError)
      }

      // Then create new assignments if any
      if (updateData.location_ids.length > 0) {
        const locationAssignments = updateData.location_ids.map((locationId: string) => ({
          user_id: userId,
          location_id: locationId,
          is_active: true,
          assigned_at: new Date().toISOString(),
        }))

        const { error: assignmentError } = await supabase
          .from("user_location_assignments")
          .upsert(locationAssignments, {
            onConflict: "user_id,location_id",
            ignoreDuplicates: false,
          })

        if (assignmentError) {
          console.error("❌ [API] Location assignment failed:", assignmentError)
          console.warn("⚠️ [API] Continuing despite location assignment error")
        } else {
          console.log("✅ [API] Location assignments updated")
        }
      }
    }

    return NextResponse.json({
      success: true,
      user: updatedProfile,
      message: "User updated successfully",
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
