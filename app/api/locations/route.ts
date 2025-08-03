import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("locations")
      .select(`
        id,
        name,
        slug,
        address,
        city,
        state,
        zip_code,
        phone,
        email,
        website,
        description,
        is_active,
        created_at,
        updated_at
      `)
      .order("name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    const { data: locations, error } = await query

    if (error) {
      console.error("Error fetching locations:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch locations",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: locations || [],
      count: locations?.length || 0,
      message: `Found ${locations?.length || 0} locations`,
    })
  } catch (error) {
    console.error("Locations API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, address, city, state, zip_code, phone, email, website, description } = body

    if (!name || !address || !city || !state) {
      return NextResponse.json(
        {
          success: false,
          error: "name, address, city, and state are required",
        },
        { status: 400 },
      )
    }

    // Generate slug from name
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")

    const { data: location, error } = await supabase
      .from("locations")
      .insert({
        name,
        slug,
        address,
        city,
        state,
        zip_code,
        phone,
        email,
        website,
        description,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create location",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: location,
        message: "Location created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Create location error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
