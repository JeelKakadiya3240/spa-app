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
    const locationId = searchParams.get("location_id")
    const isActive = searchParams.get("is_active")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    console.log("🔍 Fetching user profiles with filters:", { userId, role, locationId, isActive, limit, offset })

    let query = supabaseAdmin
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments(
          location_id,
          locations(id, name, city, state)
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

    if (locationId) {
      query = query.eq("user_location_assignments.location_id", locationId)
    }

    if (isActive !== null) {
      query = query.eq("is_active", isActive === "true")
    }

    const { data: profiles, error, count } = await query

    if (error) {
      console.error("❌ Error fetching user profiles:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch user profiles",
          message: error.message,
          details: error,
        },
        { status: 500 },
      )
    }

    console.log("✅ Successfully fetched", profiles?.length || 0, "user profiles")

    // Transform the data to include location information
    const transformedProfiles =
      profiles?.map((profile) => ({
        ...profile,
        locations: profile.user_location_assignments?.map((assignment: any) => assignment.locations) || [],
        location_count: profile.user_location_assignments?.length || 0,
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
    console.error("❌ Unexpected error fetching user profiles:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        details: error,
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const { id, first_name, last_name, email, phone, role = "staff", is_active = true, location_ids = [] } = body

    console.log("🔍 Creating user profile with data:", body)

    // Validate required fields
    if (!id || !first_name || !last_name || !email) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          message: "id, first_name, last_name, and email are required",
          received: { id, first_name, last_name, email },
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

    // Create the user profile
    const profileData = {
      id,
      first_name,
      last_name,
      full_name: `${first_name} ${last_name}`,
      email,
      phone,
      role,
      is_active,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log("🔄 Inserting user profile:", profileData)

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .insert([profileData])
      .select()
      .single()

    if (profileError) {
      console.error("❌ Error creating user profile:", profileError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create user profile",
          message: profileError.message,
          details: profileError,
        },
        { status: 500 },
      )
    }

    console.log("✅ User profile created successfully:", profile.id)

    // Create location assignments if provided
    if (location_ids.length > 0) {
      const locationAssignments = location_ids.map((locationId: string) => ({
        user_id: id,
        location_id: locationId,
        created_at: new Date().toISOString(),
      }))

      const { error: assignmentError } = await supabaseAdmin
        .from("user_location_assignments")
        .insert(locationAssignments)

      if (assignmentError) {
        console.error("❌ Error creating location assignments:", assignmentError)
        // Don't fail the profile creation, but log the error
      } else {
        console.log("✅ Location assignments created successfully")
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: profile,
        message: "User profile created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("❌ Unexpected error creating user profile:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        details: error,
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "User ID is required",
          message: "Please provide a user ID to update",
        },
        { status: 400 },
      )
    }

    console.log("🔄 Updating user profile:", id, updateData)

    // Update full_name if first_name or last_name changed
    if (updateData.first_name || updateData.last_name) {
      const { data: currentProfile } = await supabaseAdmin
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", id)
        .single()

      if (currentProfile) {
        const firstName = updateData.first_name || currentProfile.first_name
        const lastName = updateData.last_name || currentProfile.last_name
        updateData.full_name = `${firstName} ${lastName}`
      }
    }

    const profileData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .update(profileData)
      .eq("id", id)
      .select(`
        *,
        user_location_assignments(
          location_id,
          locations(id, name, city, state)
        )
      `)
      .single()

    if (profileError) {
      console.error("❌ Error updating user profile:", profileError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update user profile",
          message: profileError.message,
          details: profileError,
        },
        { status: 500 },
      )
    }

    console.log("✅ User profile updated successfully:", profile.id)

    return NextResponse.json({
      success: true,
      data: profile,
      message: "User profile updated successfully",
    })
  } catch (error) {
    console.error("❌ Unexpected error updating user profile:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        details: error,
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "User ID is required",
          message: "Please provide a user ID to delete",
        },
        { status: 400 },
      )
    }

    console.log("🔄 Soft deleting user profile:", id)

    // Soft delete by setting is_active to false
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (profileError) {
      console.error("❌ Error deleting user profile:", profileError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to delete user profile",
          message: profileError.message,
          details: profileError,
        },
        { status: 500 },
      )
    }

    console.log("✅ User profile deleted successfully:", profile.id)

    return NextResponse.json({
      success: true,
      data: profile,
      message: "User profile deleted successfully",
    })
  } catch (error) {
    console.error("❌ Unexpected error deleting user profile:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        details: error,
      },
      { status: 500 },
    )
  }
}
