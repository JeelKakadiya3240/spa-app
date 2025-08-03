import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("room_types")
      .select(`
        id,
        name,
        description,
        color,
        icon,
        is_active,
        created_at,
        updated_at
      `)
      .order("name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    const { data: roomTypes, error } = await query

    if (error) {
      console.error("Error fetching room types:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch room types",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: roomTypes || [],
      count: roomTypes?.length || 0,
      message: `Found ${roomTypes?.length || 0} room types`,
    })
  } catch (error) {
    console.error("Room types API error:", error)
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
    const { name, description, color, icon } = body

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: "name is required",
        },
        { status: 400 },
      )
    }

    const { data: roomType, error } = await supabase
      .from("room_types")
      .insert({
        name,
        description,
        color: color || "#3B82F6",
        icon: icon || "square",
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating room type:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create room type",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: roomType,
        message: "Room type created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Create room type error:", error)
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
