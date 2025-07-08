import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function GET(request: NextRequest) {
  try {
    console.log("[SERVER]🚀 [API] GET /api/users called")

    const cookieStore = await cookies()

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    })

    // Get the authorization header
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.error("[SERVER]❌ [API] No authorization header found")
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    const token = authHeader.replace("Bearer ", "")

    // Verify the JWT token
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      console.error("[SERVER]❌ [API] Authentication error:", authError)
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    // Get current user's profile to check permissions
    const { data: currentProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single()

    if (profileError || !currentProfile?.is_active) {
      console.error("[SERVER]❌ [API] Profile error:", profileError)
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    // Only admins can view all users
    if (currentProfile.role !== "admin") {
      console.error("[SERVER]❌ [API] Insufficient permissions for user:", user.id)
      return NextResponse.json({ success: false, error: "Insufficient permissions" }, { status: 403 })
    }

    // Fetch all users with their location assignments
    const { data: usersWithAssignments, error: usersError } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (
          id,
          location_id,
          assigned_at,
          assigned_until,
          is_active,
          locations (
            id,
            name,
            city,
            state
          )
        )
      `)
      .order("created_at", { ascending: false })

    if (usersError) {
      console.error("[SERVER]❌ [API] Error fetching users with assignments:", usersError)
      return NextResponse.json({ success: false, error: usersError.message }, { status: 500 })
    }

    // Get all users who have assignments (for deduplication)
    const usersWithAssignmentIds = new Set(
      (usersWithAssignments || [])
        .filter((user) => user.user_location_assignments && user.user_location_assignments.length > 0)
        .map((user) => user.id),
    )

    let usersWithoutAssignments: any[] = []

    // Only fetch users without assignments if there are users with assignments
    if (usersWithAssignmentIds.size > 0) {
      try {
        // Convert Set to Array for the not.in filter
        const assignedUserIds = Array.from(usersWithAssignmentIds)

        // Build the filter string properly for UUIDs
        const filterValue = assignedUserIds.map((id) => `"${id}"`).join(",")

        const { data: usersWithoutAssignmentsData, error: noAssignError } = await supabase
          .from("user_profiles")
          .select("*")
          .not("id", "in", `(${filterValue})`)
          .order("created_at", { ascending: false })

        if (noAssignError) {
          console.error("[SERVER]❌ [API] Error fetching users without assignments:", noAssignError.message)
          // Continue without these users rather than failing completely
        } else {
          usersWithoutAssignments = usersWithoutAssignmentsData || []
        }
      } catch (filterError) {
        console.error("[SERVER]❌ [API] Error with filter query:", filterError)
        // Continue without these users
      }
    }

    // Combine and deduplicate users
    const allUsers = [...(usersWithAssignments || []), ...usersWithoutAssignments]
    const uniqueUsers = allUsers.reduce((acc, user) => {
      if (!acc.find((existingUser) => existingUser.id === user.id)) {
        acc.push(user)
      }
      return acc
    }, [] as any[])

    // Process users to ensure consistent structure
    const processedUsers = uniqueUsers.map((user) => ({
      ...user,
      user_location_assignments: user.user_location_assignments || [],
      location_ids: user.user_location_assignments
        ? user.user_location_assignments
            .filter((assignment: any) => assignment.is_active)
            .map((assignment: any) => assignment.location_id)
        : [],
    }))

    console.log(`[SERVER]✅ [API] Successfully fetched users: ${processedUsers.length}`)

    return NextResponse.json({
      success: true,
      users: processedUsers,
    })
  } catch (error) {
    console.error("[SERVER]❌ [API] Unexpected error in GET /api/users:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("[SERVER]🚀 [API] POST /api/users called")

    const cookieStore = await cookies()

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // The `setAll` method was called from a Server Component.
          }
        },
      },
    })

    // Get the authorization header
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.error("[SERVER]❌ [API] No authorization header found")
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    const token = authHeader.replace("Bearer ", "")

    // Verify the JWT token
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      console.error("[SERVER]❌ [API] Authentication error:", authError)
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    // Get current user's profile to check permissions
    const { data: currentProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single()

    if (profileError || !currentProfile?.is_active) {
      console.error("[SERVER]❌ [API] Profile error:", profileError)
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    // Only admins can create users
    if (currentProfile.role !== "admin") {
      console.error("[SERVER]❌ [API] Insufficient permissions for user:", user.id)
      return NextResponse.json({ success: false, error: "Insufficient permissions" }, { status: 403 })
    }

    const body = await request.json()
    const { email, full_name, first_name, last_name, role = "office", password, is_active = true } = body

    if (!email || !full_name) {
      return NextResponse.json({ success: false, error: "Email and full name are required" }, { status: 400 })
    }

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle()

    if (checkError) {
      console.error("[SERVER]❌ [API] Error checking existing user:", checkError)
      return NextResponse.json({ success: false, error: checkError.message }, { status: 500 })
    }

    if (existingUser) {
      return NextResponse.json({ success: false, error: "User with this email already exists" }, { status: 409 })
    }

    // Create auth user first
    const { data: authUser, error: authCreateError } = await supabase.auth.admin.createUser({
      email,
      password: password || Math.random().toString(36).slice(-8), // Generate random password if not provided
      email_confirm: true,
    })

    if (authCreateError || !authUser.user) {
      console.error("[SERVER]❌ [API] Error creating auth user:", authCreateError)
      return NextResponse.json(
        { success: false, error: authCreateError?.message || "Failed to create auth user" },
        { status: 500 },
      )
    }

    // Create user profile
    const { data: newUser, error: profileCreateError } = await supabase
      .from("user_profiles")
      .insert({
        id: authUser.user.id,
        email,
        full_name,
        first_name: first_name || full_name.split(" ")[0],
        last_name: last_name || full_name.split(" ").slice(1).join(" "),
        role,
        is_active,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (profileCreateError) {
      console.error("[SERVER]❌ [API] Error creating user profile:", profileCreateError)

      // Clean up auth user if profile creation failed
      try {
        await supabase.auth.admin.deleteUser(authUser.user.id)
      } catch (cleanupError) {
        console.error("[SERVER]❌ [API] Error cleaning up auth user:", cleanupError)
      }

      return NextResponse.json({ success: false, error: profileCreateError.message }, { status: 500 })
    }

    console.log("[SERVER]✅ [API] User created successfully:", newUser.id)

    return NextResponse.json({
      success: true,
      user: {
        ...newUser,
        user_location_assignments: [],
        location_ids: [],
      },
    })
  } catch (error) {
    console.error("[SERVER]❌ [API] Unexpected error in POST /api/users:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("[SERVER]🚀 [API] PUT /api/users called")

    const cookieStore = await cookies()

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // The `setAll` method was called from a Server Component.
          }
        },
      },
    })

    // Get the authorization header
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.error("[SERVER]❌ [API] No authorization header found")
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    const token = authHeader.replace("Bearer ", "")

    // Verify the JWT token
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      console.error("[SERVER]❌ [API] Authentication error:", authError)
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    // Get current user's profile to check permissions
    const { data: currentProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single()

    if (profileError || !currentProfile?.is_active) {
      console.error("[SERVER]❌ [API] Profile error:", profileError)
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    // Only admins can update users
    if (currentProfile.role !== "admin") {
      console.error("[SERVER]❌ [API] Insufficient permissions for user:", user.id)
      return NextResponse.json({ success: false, error: "Insufficient permissions" }, { status: 403 })
    }

    const body = await request.json()
    const { userId, ...updates } = body

    if (!userId) {
      return NextResponse.json({ success: false, error: "User ID is required" }, { status: 400 })
    }

    // Update user profile
    const { data: updatedUser, error: updateError } = await supabase
      .from("user_profiles")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single()

    if (updateError) {
      console.error("[SERVER]❌ [API] Error updating user:", updateError)
      return NextResponse.json({ success: false, error: updateError.message }, { status: 500 })
    }

    console.log("[SERVER]✅ [API] User updated successfully:", userId)

    return NextResponse.json({
      success: true,
      user: updatedUser,
    })
  } catch (error) {
    console.error("[SERVER]❌ [API] Unexpected error in PUT /api/users:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log("[SERVER]🚀 [API] DELETE /api/users called")

    const cookieStore = await cookies()

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // The `setAll` method was called from a Server Component.
          }
        },
      },
    })

    // Get the authorization header
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.error("[SERVER]❌ [API] No authorization header found")
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    const token = authHeader.replace("Bearer ", "")

    // Verify the JWT token
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      console.error("[SERVER]❌ [API] Authentication error:", authError)
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    // Get current user's profile to check permissions
    const { data: currentProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single()

    if (profileError || !currentProfile?.is_active) {
      console.error("[SERVER]❌ [API] Profile error:", profileError)
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    // Only admins can delete users
    if (currentProfile.role !== "admin") {
      console.error("[SERVER]❌ [API] Insufficient permissions for user:", user.id)
      return NextResponse.json({ success: false, error: "Insufficient permissions" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    if (!userId) {
      return NextResponse.json({ success: false, error: "User ID is required" }, { status: 400 })
    }

    // Prevent self-deletion
    if (userId === user.id) {
      return NextResponse.json({ success: false, error: "Cannot delete your own account" }, { status: 400 })
    }

    // Soft delete: deactivate user instead of hard delete
    const { error: deactivateError } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        deactivated_at: new Date().toISOString(),
        deactivated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (deactivateError) {
      console.error("[SERVER]❌ [API] Error deactivating user:", deactivateError)
      return NextResponse.json({ success: false, error: deactivateError.message }, { status: 500 })
    }

    // End all active location assignments
    const { error: assignmentError } = await supabase
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("is_active", true)

    if (assignmentError) {
      console.error("[SERVER]❌ [API] Error ending location assignments:", assignmentError)
      // Continue - this is not critical for the deactivation
    }

    console.log("[SERVER]✅ [API] User deactivated successfully:", userId)

    return NextResponse.json({
      success: true,
      message: "User deactivated successfully",
    })
  } catch (error) {
    console.error("[SERVER]❌ [API] Unexpected error in DELETE /api/users:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 },
    )
  }
}
