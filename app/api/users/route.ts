import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Initialize Supabase client
function getSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createClient(supabaseUrl, supabaseKey)
}

export async function GET() {
  try {
    // Environment validation
    if (!process.env.SUPABASE_URL) {
      return NextResponse.json(
        {
          success: false,
          error: "SUPABASE_URL environment variable is not set",
          code: "ENV_MISSING_URL",
          hint: "Check your environment variables configuration",
        },
        { status: 500 },
      )
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "SUPABASE_SERVICE_ROLE_KEY environment variable is not set",
          code: "ENV_MISSING_KEY",
          hint: "Check your environment variables configuration",
        },
        { status: 500 },
      )
    }

    const supabase = getSupabaseClient()

    // Test database connection first
    const { data: connectionTest, error: connectionError } = await supabase.from("users").select("count").limit(1)

    if (connectionError) {
      return NextResponse.json(
        {
          success: false,
          error: "Database connection failed",
          details: connectionError.message,
          code: connectionError.code || "DB_CONNECTION_ERROR",
          hint: "Check your database connection and table structure",
        },
        { status: 503 },
      )
    }

    // Fetch users with location information
    const { data: users, error } = await supabase
      .from("users")
      .select(`
        *,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch users",
          details: error.message,
          code: error.code || "FETCH_ERROR",
          hint: error.hint || "Check your database permissions and table structure",
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: users || [],
      count: users?.length || 0,
      message: "Users fetched successfully",
    })
  } catch (error) {
    console.error("Users API Error:", error)

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
        code: "INTERNAL_ERROR",
        hint: "Check server logs for more details",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient()
    const body = await request.json()

    // Validate required fields
    const requiredFields = ["email", "first_name", "last_name", "role"]
    const missingFields = requiredFields.filter((field) => !body[field])

    if (missingFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          details: `Required fields: ${missingFields.join(", ")}`,
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      )
    }

    // Check if user already exists
    const { data: existingUser } = await supabase.from("users").select("id, email").eq("email", body.email).single()

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "User already exists",
          details: `A user with email ${body.email} already exists`,
          code: "DUPLICATE_USER",
        },
        { status: 409 },
      )
    }

    // Create new user
    const { data: newUser, error } = await supabase
      .from("users")
      .insert([
        {
          email: body.email,
          first_name: body.first_name,
          last_name: body.last_name,
          role: body.role,
          location_id: body.location_id || null,
          is_active: body.is_active !== undefined ? body.is_active : true,
        },
      ])
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create user",
          details: error.message,
          code: error.code || "CREATE_ERROR",
          hint: error.hint || "Check your data and try again",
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
    console.error("Create User Error:", error)

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    )
  }
}
