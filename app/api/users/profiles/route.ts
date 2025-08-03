import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("user_id")
    const role = searchParams.get("role")
    const isActive = searchParams.get("is_active")
    const search = searchParams.get("search")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    let query = supabaseAdmin
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments(
          id,
          location_id,
          is_active,
          assigned_at,
          assigned_until,
          locations(
            id,
            name,
            city,
            state
          )
        )
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (userId) {
      query = query.eq("id", userId)
    }

    if (role) {
      query = query.eq("role", role)
    }

    if (isActive !== null && isActive !== undefined) {
      query = query.eq("is_active", isActive === "true")
    }

    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,email.ilike.%${search}%,first_name.ilike.%${search}%,last_name.ilike.%${search}%`,
      )
    }

    const { data: profiles, error, count } = await query

    if (error) {
      console.error("Error fetching user profiles:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch user profiles",
          message: error.message,
        },
        { status: 500 },
      )
    }

    // Transform data to include location_ids for backward compatibility
    const transformedProfiles =
      profiles?.map((profile) => ({
        ...profile,
        location_ids:
          profile.user_location_assignments
            ?.filter((assignment: any) => assignment.is_active)
            ?.map((assignment: any) => assignment.location_id) || [],
      })) || []

    return NextResponse.json({
      success: true,
      data: transformedProfiles,
      count: transformedProfiles.length,
      total: count,
      pagination: {
        limit,
        offset,
        hasMore: transformedProfiles.length === limit,
      },
    })
  } catch (error) {
    console.error("Unexpected error fetching user profiles:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const {
      email,
      first_name,
      last_name,
      full_name,
      role,
      phone,
      is_active = true,
      view_all_locations = false,
      location_ids = [],
    } = body

    // Validate required fields
    if (!email || !first_name || !last_name || !role) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          message: "email, first_name, last_name, and role are required",
        },
        { status: 400 },
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email format",
          message: "Please provide a valid email address",
        },
        { status: 400 },
      )
    }

    // Check if email already exists
    const { data: existingUser, error: checkError } = await supabaseAdmin
      .from("user_profiles")
      .select("id, email")
      .eq("email", email)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Error checking existing user:", checkError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to check existing user",
          message: checkError.message,
        },
        { status: 500 },
      )
    }

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Email already exists",
          message: "A user with this email address already exists",
        },
        { status: 409 },
      )
    }

    // Create user profile
    const profileData = {
      email,
      first_name,
      last_name,
      full_name: full_name || `${first_name} ${last_name}`,
      role,
      phone,
      is_active,
      view_all_locations,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .insert([profileData])
      .select()
      .single()

    if (profileError) {
      console.error("Error creating user profile:", profileError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create user profile",
          message: profileError.message,
        },
        { status: 500 },
      )
    }

    // Create location assignments if provided
    if (location_ids.length > 0) {
      const locationAssignments = location_ids.map((locationId: string) => ({
        user_id: profile.id,
        location_id: locationId,
        assigned_at: new Date().toISOString(),
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: assignmentError } = await supabaseAdmin
        .from("user_location_assignments")
        .insert(locationAssignments)

      if (assignmentError) {
        console.error("Error creating location assignments:", assignmentError)
        // Don't fail the profile creation, but log the error
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: { ...profile, location_ids },
        message: "User profile created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating user profile:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, ...updateData } = body

    if (!user_id) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing user_id",
          message: "user_id is required for updates",
        },
        { status: 400 },
      )
    }

    // Check if user exists
    const { data: existingUser, error: checkError } = await supabaseAdmin
      .from("user_profiles")
      .select("id")
      .eq("id", user_id)
      .single()

    if (checkError || !existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "User not found",
          message: "The specified user does not exist",
        },
        { status: 404 },
      )
    }

    // Prepare profile updates
    const profileUpdateData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    // Remove location_ids from profile update as it's handled separately
    delete profileUpdateData.location_ids

    // Update full_name if first_name or last_name changed
    if (profileUpdateData.first_name || profileUpdateData.last_name) {
      const { data: currentUser } = await supabaseAdmin
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", user_id)
        .single()

      const firstName = profileUpdateData.first_name || currentUser?.first_name || ""
      const lastName = profileUpdateData.last_name || currentUser?.last_name || ""
      profileUpdateData.full_name = `${firstName} ${lastName}`.trim()
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .update(profileUpdateData)
      .eq("id", user_id)
      .select()
      .single()

    if (profileError) {
      console.error("Error updating user profile:", profileError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update user profile",
          message: profileError.message,
        },
        { status: 500 },
      )
    }

    // Handle location assignments if provided
    if (updateData.location_ids !== undefined) {
      // First, deactivate all current assignments
      await supabaseAdmin
        .from("user_location_assignments")
        .update({
          is_active: false,
          assigned_until: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user_id)

      // Then create new assignments
      if (updateData.location_ids.length > 0) {
        const locationAssignments = updateData.location_ids.map((locationId: string) => ({
          user_id: user_id,
          location_id: locationId,
          assigned_at: new Date().toISOString(),
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }))

        const { error: assignmentError } = await supabaseAdmin
          .from("user_location_assignments")
          .insert(locationAssignments)

        if (assignmentError) {
          console.error("Error updating location assignments:", assignmentError)
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: { ...profile, location_ids: updateData.location_ids || [] },
      message: "User profile updated successfully",
    })
  } catch (error) {
    console.error("Unexpected error updating user profile:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("user_id")

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing user_id",
          message: "user_id is required",
        },
        { status: 400 },
      )
    }

    // Soft delete - set is_active to false
    const { data: profile, error } = await supabaseAdmin
      .from("user_profiles")
      .update({
        is_active: false,
        deactivated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single()

    if (error) {
      console.error("Error deactivating user profile:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to deactivate user profile",
          message: error.message,
        },
        { status: 500 },
      )
    }

    // Also deactivate location assignments
    await supabaseAdmin
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)

    return NextResponse.json({
      success: true,
      data: profile,
      message: "User profile deactivated successfully",
    })
  } catch (error) {
    console.error("Unexpected error deactivating user profile:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
