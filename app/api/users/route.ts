import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET() {
  try {
    console.log("[SERVER] 🔍 API /users GET - Starting request")

    const supabase = createClient()

    // First, get all user profiles
    console.log("[SERVER] 📊 Fetching user profiles...")
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select(`
        id,
        email,
        role,
        first_name,
        last_name,
        full_name,
        phone,
        is_active,
        view_all_locations,
        current_location_id,
        primary_location_id,
        created_at,
        updated_at,
        deactivated_at,
        deactivated_by,
        reactivated_at,
        reactivated_by
      `)
      .order("created_at", { ascending: false })

    if (usersError) {
      console.error("[SERVER] ❌ Error fetching users:", usersError)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    console.log(`[SERVER] ✅ Found ${users?.length || 0} users`)

    // For each user, get their active location assignments
    const usersWithLocations = await Promise.all(
      (users || []).map(async (user) => {
        try {
          console.log(`[SERVER] 🔍 Processing user: ${user.email}`)

          // Get active location assignments for this user
          const { data: assignments, error: assignmentsError } = await supabase
            .from("user_location_assignments")
            .select(`
              id,
              location_id,
              assigned_at,
              assigned_until,
              is_active,
              locations:location_id (
                id,
                name,
                slug,
                city,
                state,
                is_active
              )
            `)
            .eq("user_id", user.id)
            .eq("is_active", true)
            .order("assigned_at", { ascending: false })

          if (assignmentsError) {
            console.error(`[SERVER] ❌ Error fetching assignments for ${user.email}:`, assignmentsError)
            // Continue with empty assignments rather than failing
          }

          const activeAssignments = assignments || []
          console.log(`[SERVER] 📍 User ${user.email} has ${activeAssignments.length} active assignments`)

          // Compute location_ids array from active assignments
          const locationIds = activeAssignments
            .filter((assignment) => assignment.locations && assignment.locations.is_active)
            .map((assignment) => assignment.location_id)

          console.log(`[SERVER] 🎯 User ${user.email} location_ids:`, locationIds)

          return {
            ...user,
            location_ids: locationIds,
            user_location_assignments: activeAssignments,
          }
        } catch (error) {
          console.error(`[SERVER] ❌ Error processing user ${user.email}:`, error)
          // Return user with empty location data rather than failing
          return {
            ...user,
            location_ids: [],
            user_location_assignments: [],
          }
        }
      }),
    )

    console.log("[SERVER] ✅ Successfully processed all users")
    console.log("[SERVER] 📊 Final user data summary:")
    usersWithLocations.forEach((user) => {
      console.log(`[SERVER]   - ${user.email}: ${user.location_ids?.length || 0} locations, active: ${user.is_active}`)
    })

    return NextResponse.json(usersWithLocations)
  } catch (error) {
    console.error("[SERVER] ❌ Unexpected error in /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("[SERVER] 🔄 API /users POST - Starting request")

    // Create Supabase client with service role
    const supabase = createClient()
    const body = await request.json()

    console.log("[SERVER] 📝 Create request body:", JSON.stringify(body, null, 2))

    const { email, password, first_name, last_name, full_name, role, phone, is_active = true } = body

    // Validate required fields
    if (!email || !password || !first_name || !last_name || !role) {
      console.log("[SERVER] ❌ Missing required fields:", {
        email: !!email,
        password: !!password,
        first_name: !!first_name,
        last_name: !!last_name,
        role: !!role,
      })
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate role is one of the allowed values
    const allowedRoles = ["admin", "office", "aesthetician", "consultant", "staff", "user"]
    if (!allowedRoles.includes(role)) {
      console.log("[SERVER] ❌ Invalid role:", role)
      return NextResponse.json(
        {
          error: `Invalid role. Must be one of: ${allowedRoles.join(", ")}`,
          allowedRoles,
        },
        { status: 400 },
      )
    }

    console.log("[SERVER] 🔐 Attempting to create auth user with email:", email)
    console.log("[SERVER] 🔑 Using service role for auth.admin.createUser")

    // Create auth user using service role
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        first_name,
        last_name,
        full_name: full_name || `${first_name} ${last_name}`.trim(),
      },
    })

    if (authError || !authData?.user) {
      console.error("[SERVER] ❌ Auth user creation failed:", {
        message: authError?.message,
        status: authError?.status,
        code: authError?.code,
      })

      // Provide detailed error information
      let errorMessage = "Failed to create user account"
      let suggestions = []

      if (authError?.message) {
        if (authError.message.includes("User not allowed")) {
          errorMessage = "User creation is not allowed"
          suggestions = [
            "Check Supabase Dashboard > Authentication > Settings",
            "Ensure 'Enable sign ups' is turned ON",
            "Check for email domain restrictions",
            "Verify your service role key has admin permissions",
          ]
        } else if (authError.message.includes("email")) {
          errorMessage = "Email address issue"
          suggestions = [
            "Email may already be in use",
            "Email format may be invalid",
            "Check for email domain restrictions in Supabase settings",
          ]
        } else if (authError.message.includes("password")) {
          errorMessage = "Password does not meet requirements"
          suggestions = ["Password must be at least 6 characters", "Check password policy in Supabase settings"]
        } else if (authError.message.includes("rate limit")) {
          errorMessage = "Too many requests"
          suggestions = ["Wait a moment and try again", "Check rate limiting settings in Supabase"]
        } else if (authError.message.includes("service_role")) {
          errorMessage = "Service role authentication issue"
          suggestions = [
            "Check SUPABASE_SERVICE_ROLE_KEY environment variable",
            "Ensure service role key is correct and has admin permissions",
            "Restart your development server after setting env vars",
          ]
        }
      }

      return NextResponse.json(
        {
          error: errorMessage,
          details: authError?.message,
          suggestions,
          debug: {
            authErrorCode: authError?.code,
            authErrorStatus: authError?.status,
          },
        },
        { status: 400 },
      )
    }

    console.log("[SERVER] ✅ Auth user created successfully:", authData.user.id)

    // Create user profile with validated role
    const profileData = {
      id: authData.user.id,
      email,
      first_name,
      last_name,
      full_name: full_name || `${first_name} ${last_name}`.trim(),
      role, // This is now validated to be one of the allowed roles
      phone: phone || null,
      is_active,
      view_all_locations: role === "admin",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log("[SERVER] 📝 Creating user profile:", JSON.stringify(profileData, null, 2))

    const { data: profileResult, error: profileError } = await supabase
      .from("user_profiles")
      .insert([profileData])
      .select()
      .single()

    if (profileError) {
      console.error("[SERVER] ❌ Error creating user profile:", {
        message: profileError.message,
        details: profileError.details,
        hint: profileError.hint,
        code: profileError.code,
      })

      // Try to clean up auth user
      console.log("[SERVER] 🧹 Attempting to clean up auth user...")
      try {
        await supabase.auth.admin.deleteUser(authData.user.id)
        console.log("[SERVER] ✅ Auth user cleaned up successfully")
      } catch (cleanupError) {
        console.error("[SERVER] ❌ Failed to clean up auth user:", cleanupError)
      }

      return NextResponse.json(
        {
          error: `Profile creation failed: ${profileError.message}`,
          details: profileError.details,
          hint: profileError.hint,
        },
        { status: 500 },
      )
    }

    console.log("[SERVER] ✅ User profile created successfully")

    return NextResponse.json({
      success: true,
      user: profileResult,
      message: "User created successfully",
    })
  } catch (error) {
    console.error("[SERVER] ❌ Unexpected error in POST /api/users:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("[SERVER] 🔄 API /users PUT - Starting request")

    const supabase = createClient()
    const body = await request.json()

    console.log("[SERVER] 📝 Update request body:", JSON.stringify(body, null, 2))

    const { id, first_name, last_name, role, view_all_locations, is_active, location_ids, current_location_id } = body

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    // Validate role if provided
    if (role) {
      const allowedRoles = ["admin", "office", "aesthetician", "consultant", "staff", "user"]
      if (!allowedRoles.includes(role)) {
        return NextResponse.json(
          {
            error: `Invalid role. Must be one of: ${allowedRoles.join(", ")}`,
            allowedRoles,
          },
          { status: 400 },
        )
      }
    }

    // First, check if user exists
    console.log("[SERVER] 🔍 Checking if user exists:", id)
    const { data: existingUser, error: checkError } = await supabase
      .from("user_profiles")
      .select("id, email")
      .eq("id", id)
      .maybeSingle()

    if (checkError) {
      console.error("[SERVER] ❌ Error checking user existence:", checkError)
      return NextResponse.json({ error: "Failed to verify user" }, { status: 500 })
    }

    if (!existingUser) {
      console.error("[SERVER] ❌ User not found:", id)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    console.log("[SERVER] ✅ User exists:", existingUser.email)

    // Calculate full_name
    const full_name = `${first_name || ""} ${last_name || ""}`.trim()

    // Prepare update data, removing undefined values
    const updateData: any = {
      first_name,
      last_name,
      full_name,
      role,
      view_all_locations: view_all_locations || false,
      is_active: is_active !== undefined ? is_active : true,
      updated_at: new Date().toISOString(),
    }

    // Handle current_location_id
    if (current_location_id) {
      updateData.current_location_id = current_location_id
    } else {
      updateData.current_location_id = null
    }

    // Remove undefined values
    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) {
        delete updateData[key]
      }
    })

    console.log("[SERVER] 📝 Cleaned update data:", JSON.stringify(updateData, null, 2))

    // Update user profile - use update without select first, then fetch separately
    console.log("[SERVER] 🔄 Updating user profile...")
    const { error: updateError } = await supabase.from("user_profiles").update(updateData).eq("id", id)

    if (updateError) {
      console.error("[SERVER] ❌ Error updating user:", updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    console.log("[SERVER] ✅ User profile updated successfully")

    // Now fetch the updated user
    const { data: updatedUser, error: fetchError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", id)
      .single()

    if (fetchError) {
      console.error("[SERVER] ❌ Error fetching updated user:", fetchError)
      return NextResponse.json({ error: "User updated but failed to fetch result" }, { status: 500 })
    }

    console.log("[SERVER] ✅ Fetched updated user:", updatedUser.email)

    // Handle location assignments if not admin and not view_all_locations
    if (role !== "admin" && !view_all_locations && Array.isArray(location_ids)) {
      console.log("[SERVER] 🏢 Updating location assignments for user:", id)

      // First, deactivate all existing assignments
      const { error: deactivateError } = await supabase
        .from("user_location_assignments")
        .update({ is_active: false, assigned_until: new Date().toISOString() })
        .eq("user_id", id)
        .eq("is_active", true)

      if (deactivateError) {
        console.error("[SERVER] ❌ Error deactivating existing assignments:", deactivateError)
      } else {
        console.log("[SERVER] ✅ Deactivated existing assignments")
      }

      // Then create new assignments
      if (location_ids.length > 0) {
        const assignments = location_ids.map((location_id) => ({
          user_id: id,
          location_id,
          assigned_at: new Date().toISOString(),
          is_active: true,
        }))

        console.log("[SERVER] 📝 Creating new assignments:", assignments.length)
        const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

        if (assignmentError) {
          console.error("[SERVER] ❌ Error creating location assignments:", assignmentError)
          // Don't fail the whole request for assignment errors
        } else {
          console.log("[SERVER] ✅ Location assignments created successfully")
        }
      }
    } else if (role === "admin" || view_all_locations) {
      // For admin users or users with all location access, deactivate all specific assignments
      console.log("[SERVER] 🏢 Deactivating location assignments for admin/all-access user:", id)

      const { error: deactivateError } = await supabase
        .from("user_location_assignments")
        .update({ is_active: false, assigned_until: new Date().toISOString() })
        .eq("user_id", id)
        .eq("is_active", true)

      if (deactivateError) {
        console.error("[SERVER] ❌ Error deactivating assignments for admin user:", deactivateError)
      } else {
        console.log("[SERVER] ✅ Deactivated assignments for admin/all-access user")
      }
    }

    // Get fresh location assignments for the response
    console.log("[SERVER] 🔍 Fetching fresh location assignments...")
    const { data: freshAssignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select(`
        id,
        location_id,
        assigned_at,
        assigned_until,
        is_active,
        locations:location_id (
          id,
          name,
          slug,
          city,
          state,
          is_active
        )
      `)
      .eq("user_id", id)
      .eq("is_active", true)
      .order("assigned_at", { ascending: false })

    if (assignmentsError) {
      console.error("[SERVER] ❌ Error fetching fresh assignments:", assignmentsError)
    }

    const activeAssignments = freshAssignments || []
    const finalLocationIds = activeAssignments.map((assignment) => assignment.location_id)

    // Return the updated user with location data
    const finalUser = {
      ...updatedUser,
      location_ids: finalLocationIds,
      user_location_assignments: activeAssignments,
    }

    console.log("[SERVER] ✅ Returning updated user with location data:", {
      email: finalUser.email,
      location_ids: finalUser.location_ids,
      assignments_count: finalUser.user_location_assignments?.length || 0,
    })

    return NextResponse.json({
      success: true,
      user: finalUser,
      message: "User updated successfully",
    })
  } catch (error) {
    console.error("[SERVER] ❌ Unexpected error in PUT /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
