import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Initialize Supabase client with proper error handling
function createSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) {
    throw new Error("SUPABASE_URL environment variable is missing")
  }

  if (!supabaseKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is missing")
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

export async function GET(request: NextRequest) {
  try {
    // Initialize Supabase client
    const supabase = createSupabaseClient()

    // Test database connection
    const { error: connectionError } = await supabase.from("users").select("count").limit(1)

    if (connectionError) {
      console.error("Database connection error:", connectionError)
      return NextResponse.json(
        {
          success: false,
          error: "Database connection failed",
          details: connectionError.message,
          code: connectionError.code,
          hint: "Check your Supabase configuration and ensure the users table exists",
        },
        { status: 503 },
      )
    }

    // Fetch users with location information
    const { data: users, error: fetchError } = await supabase
      .from("users")
      .select(`
        id,
        email,
        first_name,
        last_name,
        full_name,
        role,
        location_id,
        is_active,
        created_at,
        updated_at,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (fetchError) {
      console.error("Users fetch error:", fetchError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch users",
          details: fetchError.message,
          code: fetchError.code,
          hint: fetchError.hint || "Check your database permissions and table structure",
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
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Users API error:", error)

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("environment variable")) {
        return NextResponse.json(
          {
            success: false,
            error: "Configuration error",
            details: error.message,
            code: "ENV_CONFIG_ERROR",
            hint: "Please check your environment variables in your deployment settings",
          },
          { status: 500 },
        )
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error occurred",
        code: "INTERNAL_ERROR",
        hint: "Please try again or check server logs for more details",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createSupabaseClient()
    const body = await request.json()

    // Validate required fields
    const requiredFields = ["email", "first_name", "last_name", "role"]
    const missingFields = requiredFields.filter((field) => !body[field])

    if (missingFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          details: `The following fields are required: ${missingFields.join(", ")}`,
          code: "VALIDATION_ERROR",
          missing_fields: missingFields,
        },
        { status: 400 },
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(body.email)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email format",
          details: "Please provide a valid email address",
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      )
    }

    // Validate role
    const validRoles = ["admin", "manager", "therapist", "receptionist"]
    if (!validRoles.includes(body.role)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid role",
          details: `Role must be one of: ${validRoles.join(", ")}`,
          code: "VALIDATION_ERROR",
          valid_roles: validRoles,
        },
        { status: 400 },
      )
    }

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from("users")
      .select("id, email")
      .eq("email", body.email)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      // PGRST116 means no rows returned, which is what we want
      return NextResponse.json(
        {
          success: false,
          error: "Failed to check existing user",
          details: checkError.message,
          code: checkError.code,
        },
        { status: 500 },
      )
    }

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "User already exists",
          details: `A user with email ${body.email} already exists`,
          code: "DUPLICATE_USER",
          existing_user_id: existingUser.id,
        },
        { status: 409 },
      )
    }

    // Create new user (UUID will be auto-generated)
    const { data: newUser, error: createError } = await supabase
      .from("users")
      .insert([
        {
          email: body.email,
          first_name: body.first_name,
          last_name: body.last_name,
          role: body.role,
          location_id: body.location_id || null,
          is_active: body.is_active !== undefined ? body.is_active : true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (createError) {
      console.error("User creation error:", createError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create user",
          details: createError.message,
          code: createError.code,
          hint: createError.hint || "Check your data and try again",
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
    console.error("Create user error:", error)

    if (error instanceof Error && error.message.includes("environment variable")) {
      return NextResponse.json(
        {
          success: false,
          error: "Configuration error",
          details: error.message,
          code: "ENV_CONFIG_ERROR",
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error occurred",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    )
  }
}
