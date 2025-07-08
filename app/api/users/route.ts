import { createServerClient } from "@/lib/supabase"
import { type NextRequest, NextResponse } from "next/server"

// Helper function to verify authentication and get current user
async function getCurrentUser(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return { error: "Missing or invalid authorization header" }
    }

    const token = authHeader.substring(7) // Remove "Bearer " prefix

    // Create server client for admin operations
    const supabase = createServerClient()

    // Verify the token
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      console.error("❌ [API] Auth verification failed:", authError)
      return { error: "Invalid authentication token" }
    }

    // Get user profile to check role
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      console.error("❌ [API] Profile fetch failed:", profileError)
      return { error: "User profile not found" }
    }

    // Check if user is admin
    if (profile.role !== "admin") {
      return { error: "Admin access required" }
    }

    return { user: profile }
  } catch (error) {
    console.error("❌ [API] Auth error:", error)
    return { error: "Authentication failed" }
  }
}

// GET /api/users - Get all users (admin only)
export async function GET(request: NextRequest) {
  try {
    console.log("🚀 [API] GET /api/users called")

    // Verify authentication and admin role
    const authResult = await getCurrentUser(request)
    if (authResult.error) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: 401 })
    }

    const supabase = createServerClient()

    // Get all users including deactivated ones for admin purposes
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .order("is_active", { ascending: false }) // Active users first
      .order("full_name")

    if (usersError) {
      console.error("❌ [API] Error fetching users:", usersError)
      return NextResponse.json({ success: false, error: usersError.message }, { status: 500 })
    }

    console.log(`📊 [API] Found ${users?.length || 0} users`)

    // For each user, get their location assignments
    const usersWithLocations: any[] = []

    for (const user of users || []) {
      // Get location assignments
      const { data: assignments, error: assignmentError } = await supabase
        .from("user_location_assignments")
        .select("location_id, locations!inner (id, name, city, state, is_active)")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .eq("locations.is_active", true)

      if (assignmentError) {
        console.error(`❌ [API] Error fetching assignments for user ${user.id}:`, assignmentError)
        // Continue without assignments
      }

      // Compute location_ids for backward compatibility
      const location_ids = assignments?.map((a) => a.location_id) || []
      const location_names = assignments?.map((a) => a.locations?.name).filter(Boolean) || []

      usersWithLocations.push({
        ...user,
        location_ids,
        location_names,
      })
    }

    console.log(`✅ [API] Returning ${usersWithLocations.length} users with location data`)

    return NextResponse.json({
      success: true,
      users: usersWithLocations,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in GET /api/users:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 },
    )
  }
}

// POST /api/users - Create new user (admin only)
export async function POST(request: NextRequest) {
  try {
    console.log("🚀 [API] POST /api/users called")

    // Verify authentication and admin role
    const authResult = await getCurrentUser(request)
    if (authResult.error) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: 401 })
    }

    const currentUser = authResult.user!
    console.log("✅ [API] Authenticated admin user:", currentUser.email)

    const body = await request.json()
    const { email, password, first_name, last_name, role, location_ids, current_location_id } = body

    console.log("📝 [API] Creating user with data:", { email, first_name, last_name, role, location_ids })

    // Validate required fields
    if (!email || !password || !first_name || !last_name || !role) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    const supabase = createServerClient()

    // Create user in auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
    })

    if (authError) {
      console.error("❌ [API] Auth user creation failed:", authError)
      return NextResponse.json({ success: false, error: authError.message }, { status: 400 })
    }

    if (!authData.user) {
      return NextResponse.json({ success: false, error: "Failed to create auth user" }, { status: 400 })
    }

    console.log("✅ [API] Auth user created:", authData.user.id)

    // Create user profile
    const full_name = `${first_name} ${last_name}`.trim()
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        id: authData.user.id,
        email,
        first_name,
        last_name,
        full_name,
        role,
        current_location_id,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Profile creation failed:", profileError)

      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)

      return NextResponse.json({ success: false, error: profileError.message }, { status: 400 })
    }

    console.log("✅ [API] User profile created:", profile.id)

    // Create location assignments if provided
    if (location_ids && Array.isArray(location_ids) && location_ids.length > 0) {
      const assignments = location_ids.map((locationId: string) => ({
        user_id: authData.user.id,
        location_id: locationId,
        assigned_by: currentUser.id,
        assigned_at: new Date().toISOString(),
        is_active: true,
      }))

      const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

      if (assignmentError) {
        console.error("❌ [API] Location assignment failed:", assignmentError)
        // Don't fail the entire operation, just log the error
      } else {
        console.log("✅ [API] Location assignments created:", location_ids.length)
      }
    }

    return NextResponse.json({
      success: true,
      profile,
      message: "User created successfully",
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/users:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

// PUT /api/users - Update user (admin only)
export async function PUT(request: NextRequest) {
  try {
    console.log("🚀 [API] PUT /api/users called")

    // Verify authentication and admin role
    const authResult = await getCurrentUser(request)
    if (authResult.error) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: 401 })
    }

    const currentUser = authResult.user!
    const body = await request.json()
    const { userId, updateData } = body

    console.log("📝 [API] Updating user:", userId, updateData)

    if (!userId || !updateData) {
      return NextResponse.json({ success: false, error: "Missing userId or updateData" }, { status: 400 })
    }

    // Prevent admin from deactivating themselves
    if (userId === currentUser.id && updateData.is_active === false) {
      return NextResponse.json({ success: false, error: "Cannot deactivate your own account" }, { status: 400 })
    }

    const supabase = createServerClient()

    // Update user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Profile update failed:", profileError)
      return NextResponse.json({ success: false, error: profileError.message }, { status: 400 })
    }

    // Handle location assignments if provided
    if (updateData.location_ids && Array.isArray(updateData.location_ids)) {
      // First, deactivate all current assignments
      await supabase
        .from("user_location_assignments")
        .update({
          is_active: false,
          assigned_until: new Date().toISOString(),
        })
        .eq("user_id", userId)
        .eq("is_active", true)

      // Then create new assignments
      if (updateData.location_ids.length > 0) {
        const assignments = updateData.location_ids.map((locationId: string) => ({
          user_id: userId,
          location_id: locationId,
          assigned_by: currentUser.id,
          assigned_at: new Date().toISOString(),
          is_active: true,
        }))

        const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

        if (assignmentError) {
          console.error("❌ [API] Location assignment update failed:", assignmentError)
          // Don't fail the entire operation
        }
      }
    }

    console.log("✅ [API] User updated successfully:", profile.id)

    return NextResponse.json({
      success: true,
      profile,
      message: "User updated successfully",
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in PUT /api/users:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
