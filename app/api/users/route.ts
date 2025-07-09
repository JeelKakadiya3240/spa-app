import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Create a server-side Supabase client with service role key
function createServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

export async function GET() {
  try {
    console.log("🔍 [API] GET /api/users called")

    const supabase = createServerClient()

    // Get all user profiles with their location assignments
    const { data: profiles, error } = await supabase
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
            slug,
            city,
            state,
            is_active
          )
        )
      `)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("❌ [API] Error fetching users:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Process users to add computed location_ids
    const processedUsers = (profiles || []).map((profile) => {
      const activeAssignments =
        profile.user_location_assignments?.filter(
          (assignment) => assignment.is_active && assignment.locations?.is_active,
        ) || []

      const location_ids = activeAssignments.map((assignment) => assignment.location_id)

      return {
        ...profile,
        location_ids,
        user_location_assignments: activeAssignments,
      }
    })

    console.log("✅ [API] Users fetched successfully:", processedUsers.length)
    return NextResponse.json(processedUsers)
  } catch (error) {
    console.error("❌ [API] Unexpected error in GET /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("🔍 [API] POST /api/users called")

    const body = await request.json()
    const { email, full_name, first_name, last_name, role, location_ids, password, view_all_locations } = body

    console.log("📝 [API] Creating user with data:", {
      email,
      full_name,
      role,
      location_ids,
      view_all_locations,
      password: password ? "***" : "not provided",
    })

    if (!email || !password || !role) {
      return NextResponse.json({ error: "Email, password, and role are required" }, { status: 400 })
    }

    const supabase = createServerClient()

    // Step 1: Create auth user
    console.log("🔐 [API] Creating auth user...")
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (authError) {
      console.error("❌ [API] Auth user creation failed:", authError)
      return NextResponse.json({ error: `Failed to create auth user: ${authError.message}` }, { status: 400 })
    }

    if (!authData.user) {
      console.error("❌ [API] No user returned from auth creation")
      return NextResponse.json({ error: "Failed to create auth user - no user returned" }, { status: 400 })
    }

    console.log("✅ [API] Auth user created:", authData.user.id)

    // Step 2: Create user profile
    console.log("👤 [API] Creating user profile...")
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        id: authData.user.id,
        email,
        full_name: full_name || `${first_name || ""} ${last_name || ""}`.trim(),
        first_name: first_name || "",
        last_name: last_name || "",
        role,
        is_active: true,
        view_all_locations: view_all_locations || false,
      })
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Profile creation failed:", profileError)
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json({ error: `Failed to create user profile: ${profileError.message}` }, { status: 400 })
    }

    console.log("✅ [API] User profile created:", profile.id)

    // Step 3: Create location assignments if provided and not view_all_locations
    let locationAssignments: any[] = []
    if (location_ids && location_ids.length > 0 && !view_all_locations) {
      console.log("📍 [API] Creating location assignments:", location_ids)

      const assignmentData = location_ids.map((locationId: string) => ({
        user_id: authData.user.id,
        location_id: locationId,
        is_active: true,
        assigned_at: new Date().toISOString(),
      }))

      const { data: assignments, error: assignmentError } = await supabase
        .from("user_location_assignments")
        .insert(assignmentData)
        .select(`
          id,
          location_id,
          assigned_at,
          assigned_until,
          is_active,
          locations (
            id,
            name,
            slug,
            city,
            state,
            is_active
          )
        `)

      if (assignmentError) {
        console.error("❌ [API] Location assignment failed:", assignmentError)
        console.log("⚠️ [API] Continuing without location assignments")
      } else {
        console.log("✅ [API] Location assignments created:", assignments?.length || 0)
        locationAssignments = assignments || []
      }
    }

    // Step 4: Return complete user data with location assignments
    const completeUser = {
      ...profile,
      location_ids: locationAssignments.map((assignment) => assignment.location_id),
      user_location_assignments: locationAssignments,
    }

    console.log("🎉 [API] User creation completed successfully")
    return NextResponse.json({
      message: "User created successfully",
      user: completeUser,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("🔍 [API] PUT /api/users called")

    const body = await request.json()
    const { userId, email, full_name, first_name, last_name, role, location_ids, is_active, view_all_locations } = body

    console.log("📝 [API] Updating user with data:", {
      userId,
      email,
      full_name,
      role,
      location_ids,
      is_active,
      view_all_locations,
    })

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    const supabase = createServerClient()

    // Step 1: Update user profile
    console.log("👤 [API] Updating user profile...")
    const updateData: any = {}

    if (email !== undefined) updateData.email = email
    if (full_name !== undefined) updateData.full_name = full_name
    if (first_name !== undefined) updateData.first_name = first_name
    if (last_name !== undefined) updateData.last_name = last_name
    if (role !== undefined) updateData.role = role
    if (is_active !== undefined) updateData.is_active = is_active
    if (view_all_locations !== undefined) updateData.view_all_locations = view_all_locations

    // Calculate full_name if first_name or last_name provided
    if (first_name !== undefined || last_name !== undefined) {
      const { data: currentUser } = await supabase
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", userId)
        .single()

      const firstName = first_name !== undefined ? first_name : currentUser?.first_name || ""
      const lastName = last_name !== undefined ? last_name : currentUser?.last_name || ""
      updateData.full_name = `${firstName} ${lastName}`.trim()
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .update(updateData)
      .eq("id", userId)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Profile update failed:", profileError)
      return NextResponse.json({ error: `Failed to update user profile: ${profileError.message}` }, { status: 400 })
    }

    console.log("✅ [API] User profile updated:", profile.id)

    // Step 2: Update location assignments if provided
    if (location_ids !== undefined) {
      console.log("📍 [API] Updating location assignments:", location_ids)

      // First, deactivate all existing assignments
      await supabase
        .from("user_location_assignments")
        .update({
          is_active: false,
          assigned_until: new Date().toISOString(),
        })
        .eq("user_id", userId)

      // Then create new active assignments if not view_all_locations
      if (location_ids.length > 0 && !view_all_locations) {
        const locationAssignments = location_ids.map((locationId: string) => ({
          user_id: userId,
          location_id: locationId,
          is_active: true,
          assigned_at: new Date().toISOString(),
        }))

        const { error: assignmentError } = await supabase
          .from("user_location_assignments")
          .upsert(locationAssignments, {
            onConflict: "user_id,location_id",
          })

        if (assignmentError) {
          console.error("❌ [API] Location assignment update failed:", assignmentError)
          console.log("⚠️ [API] Continuing without location assignment updates")
        } else {
          console.log("✅ [API] Location assignments updated")
        }
      }
    }

    console.log("🎉 [API] User update completed successfully")
    return NextResponse.json({
      message: "User updated successfully",
      user: profile,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in PUT /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log("🔍 [API] DELETE /api/users called")

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    console.log("🗑️ [API] Deactivating user:", id)

    const supabase = createServerClient()

    // Soft delete by setting is_active to false
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        deactivated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] User deactivation failed:", profileError)
      return NextResponse.json({ error: `Failed to deactivate user: ${profileError.message}` }, { status: 400 })
    }

    // Also deactivate location assignments
    await supabase
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
      })
      .eq("user_id", id)

    console.log("✅ [API] User deactivated successfully:", profile.id)
    return NextResponse.json({
      message: "User deactivated successfully",
      user: profile,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in DELETE /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
