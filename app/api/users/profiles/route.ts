import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const includeLocations = searchParams.get("includeLocations") === "true"

    if (userId) {
      // Get specific user profile
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", userId)
        .single()

      if (profileError) {
        console.error("Profile fetch error:", profileError)
        return NextResponse.json({ error: "Profile not found" }, { status: 404 })
      }

      let locationAssignments = []
      if (includeLocations) {
        // Fetch location assignments separately to avoid relationship conflicts
        const { data: assignments, error: assignmentError } = await supabase
          .from("user_location_assignments")
          .select(`
            *,
            locations (
              id,
              name,
              slug,
              address,
              city,
              state,
              zip_code,
              phone,
              email
            )
          `)
          .eq("user_id", userId)
          .eq("is_active", true)

        if (!assignmentError && assignments) {
          locationAssignments = assignments
        }
      }

      return NextResponse.json({
        success: true,
        data: {
          ...profile,
          locationAssignments: includeLocations ? locationAssignments : undefined,
        },
      })
    }

    // Get all user profiles
    const { data: profiles, error: profilesError } = await supabase
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false })

    if (profilesError) {
      console.error("Profiles fetch error:", profilesError)
      return NextResponse.json({ error: "Failed to fetch profiles" }, { status: 500 })
    }

    // If including locations, fetch assignments for all users
    if (includeLocations && profiles) {
      const userIds = profiles.map((p) => p.id)
      const { data: allAssignments } = await supabase
        .from("user_location_assignments")
        .select(`
          user_id,
          locations (
            id,
            name,
            slug,
            city,
            state
          )
        `)
        .in("user_id", userIds)
        .eq("is_active", true)

      // Group assignments by user_id
      const assignmentsByUser = (allAssignments || []).reduce(
        (acc, assignment) => {
          if (!acc[assignment.user_id]) {
            acc[assignment.user_id] = []
          }
          acc[assignment.user_id].push(assignment)
          return acc
        },
        {} as Record<string, any[]>,
      )

      // Add assignments to profiles
      profiles.forEach((profile) => {
        profile.locationAssignments = assignmentsByUser[profile.id] || []
      })
    }

    return NextResponse.json({
      success: true,
      data: profiles,
      count: profiles.length,
    })
  } catch (error) {
    console.error("User profiles API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      email,
      full_name,
      role = "staff",
      phone,
      emergency_contact,
      emergency_phone,
      hire_date,
      hourly_rate,
      is_active = true,
      location_ids = [],
    } = body

    // Validate required fields
    if (!email || !full_name) {
      return NextResponse.json({ error: "Email and full name are required" }, { status: 400 })
    }

    // Create user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        email,
        full_name,
        role,
        phone,
        emergency_contact,
        emergency_phone,
        hire_date,
        hourly_rate,
        is_active,
      })
      .select()
      .single()

    if (profileError) {
      console.error("Profile creation error:", profileError)
      return NextResponse.json({ error: "Failed to create profile" }, { status: 500 })
    }

    // Assign to locations if provided
    if (location_ids.length > 0) {
      const assignments = location_ids.map((locationId: string) => ({
        user_id: profile.id,
        location_id: locationId,
        assigned_by: profile.id, // Self-assigned for now
        is_active: true,
      }))

      const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

      if (assignmentError) {
        console.error("Location assignment error:", assignmentError)
        // Don't fail the whole operation, just log the error
      }
    }

    return NextResponse.json({
      success: true,
      data: profile,
      message: "User profile created successfully",
    })
  } catch (error) {
    console.error("User profile creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, location_ids, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    // Update user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (profileError) {
      console.error("Profile update error:", profileError)
      return NextResponse.json({ error: "Failed to update profile" }, { status: 500 })
    }

    // Update location assignments if provided
    if (location_ids !== undefined) {
      // Deactivate existing assignments
      await supabase.from("user_location_assignments").update({ is_active: false }).eq("user_id", id)

      // Create new assignments
      if (location_ids.length > 0) {
        const assignments = location_ids.map((locationId: string) => ({
          user_id: id,
          location_id: locationId,
          assigned_by: id, // Self-assigned for now
          is_active: true,
        }))

        const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

        if (assignmentError) {
          console.error("Location assignment error:", assignmentError)
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: profile,
      message: "User profile updated successfully",
    })
  } catch (error) {
    console.error("User profile update error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    // Soft delete - set is_active to false
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single()

    if (profileError) {
      console.error("Profile deletion error:", profileError)
      return NextResponse.json({ error: "Failed to delete profile" }, { status: 500 })
    }

    // Deactivate location assignments
    await supabase.from("user_location_assignments").update({ is_active: false }).eq("user_id", userId)

    return NextResponse.json({
      success: true,
      data: profile,
      message: "User profile deleted successfully",
    })
  } catch (error) {
    console.error("User profile deletion error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
