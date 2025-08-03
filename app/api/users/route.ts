import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase environment variables")
}

const supabase = createClient(supabaseUrl!, supabaseKey!)

export async function GET(request: NextRequest) {
  try {
    // Validate environment variables
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          error: "Server configuration error",
          details: "Missing required environment variables",
          code: "CONFIG_ERROR",
        },
        { status: 500 },
      )
    }

    // Test database connection
    const { data: connectionTest, error: connectionError } = await supabase.from("users").select("count").limit(1)

    if (connectionError) {
      return NextResponse.json(
        {
          error: "Database connection failed",
          details: connectionError.message,
          code: "DB_CONNECTION_ERROR",
        },
        { status: 503 },
      )
    }

    // Fetch users with location information
    const { data: users, error } = await supabase
      .from("users")
      .select(`
        id,
        email,
        first_name,
        last_name,
        role,
        is_active,
        created_at,
        updated_at,
        location_id,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Supabase query error:", error)
      return NextResponse.json(
        {
          error: "Failed to fetch users",
          details: error.message,
          code: error.code || "QUERY_ERROR",
        },
        { status: 500 },
      )
    }

    // Return successful response
    return NextResponse.json({
      success: true,
      data: users || [],
      count: users?.length || 0,
      message: users?.length ? `Found ${users.length} users` : "No users found",
    })
  } catch (error) {
    console.error("Unexpected error in users API:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Validate environment variables
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          error: "Server configuration error",
          details: "Missing required environment variables",
        },
        { status: 500 },
      )
    }

    const body = await request.json()
    const { email, first_name, last_name, role, location_id } = body

    // Validate required fields
    if (!email || !first_name || !last_name || !role) {
      return NextResponse.json(
        {
          error: "Missing required fields",
          details: "email, first_name, last_name, and role are required",
        },
        { status: 400 },
      )
    }

    // Check if user already exists
    const { data: existingUser } = await supabase.from("users").select("id, email").eq("email", email).single()

    if (existingUser) {
      return NextResponse.json(
        {
          error: "User already exists",
          details: `A user with email ${email} already exists`,
        },
        { status: 409 },
      )
    }

    // Create new user
    const { data: newUser, error } = await supabase
      .from("users")
      .insert([
        {
          email,
          first_name,
          last_name,
          role,
          location_id,
          is_active: true,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating user:", error)
      return NextResponse.json(
        {
          error: "Failed to create user",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: newUser,
        message: "User created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating user:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
