import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category_id = searchParams.get("category_id")
    const location_id = searchParams.get("location_id")
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        category_id,
        is_active,
        created_at,
        updated_at,
        treatment_categories(
          id,
          name,
          description
        )
      `)
      .order("name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (category_id) {
      query = query.eq("category_id", category_id)
    }

    const { data: treatments, error } = await query

    if (error) {
      console.error("Error fetching treatments:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch treatments",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: treatments || [],
      count: treatments?.length || 0,
      message: `Found ${treatments?.length || 0} treatments`,
    })
  } catch (error) {
    console.error("Treatments API error:", error)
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
    const { name, description, duration, base_price, category_id } = body

    if (!name || !duration || !base_price) {
      return NextResponse.json(
        {
          success: false,
          error: "name, duration, and base_price are required",
        },
        { status: 400 },
      )
    }

    const { data: treatment, error } = await supabase
      .from("treatments")
      .insert({
        name,
        description,
        duration,
        base_price,
        category_id,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating treatment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create treatment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: treatment,
        message: "Treatment created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Create treatment error:", error)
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
