import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("equipment")
      .select(`
        id,
        name,
        description,
        category,
        is_active,
        created_at,
        updated_at
      `)
      .order("category")
      .order("name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (category) {
      query = query.eq("category", category)
    }

    const { data: equipment, error } = await query

    if (error) {
      console.error("Error fetching equipment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch equipment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: equipment || [],
      count: equipment?.length || 0,
      message: `Found ${equipment?.length || 0} equipment items`,
    })
  } catch (error) {
    console.error("Equipment API error:", error)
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
    const { name, description, category } = body

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: "name is required",
        },
        { status: 400 },
      )
    }

    const { data: equipment, error } = await supabase
      .from("equipment")
      .insert({
        name,
        description,
        category: category || "General",
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating equipment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create equipment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: equipment,
        message: "Equipment created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Create equipment error:", error)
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
