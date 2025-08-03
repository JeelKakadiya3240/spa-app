import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("user_id")
    const role = searchParams.get("role")
    const active = searchParams.get("active")

    let query = supabase
      .from("user_profiles")
      .select(`
        id,
        email,
        first_name,
        last_name,
        full_name,
        role,
        is_active,
        created_at,
        updated_at,
        current_location_id,
        primary_location_id,
        view_all_locations
      `)
      .order("created_at", { ascending: false })

    if (userId) {
      query = query.eq("id", userId)
    }

    if (role) {
      query = query.eq("role", role)
    }

    if (active !== null) {
      query = query.eq("is_active", active === "true")
    }

    const { data: profiles, error } = await query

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

    return NextResponse.json({
      success: true,
      message: `Found ${profiles?.length || 0} user profiles`,
      data: profiles || [],
      count: profiles?.length || 0,
    })
  } catch (error) {
    console.error("User profiles error:", error)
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
    const { email, first_name, last_name, role, location_id } = body

    // Basic validation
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

    // Create user profile
    const { data: profile, error: createError } = await supabase
      .from("user_profiles")
      .insert({
        email,
        first_name,
        last_name,
        full_name: `${first_name} ${last_name}`,
        role,
        current_location_id: location_id,
        primary_location_id: location_id,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (createError) {
      console.error("Error creating user profile:", createError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create user profile",
          message: createError.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      message: "User profile created successfully",
      data: profile,
    })
  } catch (error) {
    console.error("Create user profile error:", error)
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
