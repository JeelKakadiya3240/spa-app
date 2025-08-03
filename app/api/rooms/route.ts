import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const location_id = searchParams.get("location_id")
    const room_type_id = searchParams.get("room_type_id")
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("rooms")
      .select(`
        id,
        name,
        description,
        capacity,
        is_active,
        location_id,
        room_type_id,
        created_at,
        updated_at,
        locations(
          id,
          name,
          slug,
          address,
          city,
          state
        ),
        room_types(
          id,
          name,
          description,
          color,
          icon
        )
      `)
      .order("location_id")
      .order("name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (location_id) {
      query = query.eq("location_id", location_id)
    }

    if (room_type_id) {
      query = query.eq("room_type_id", room_type_id)
    }

    const { data: rooms, error } = await query

    if (error) {
      console.error("Error fetching rooms:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch rooms",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: rooms || [],
      count: rooms?.length || 0,
      message: `Found ${rooms?.length || 0} rooms`,
    })
  } catch (error) {
    console.error("Rooms API error:", error)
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
    const { name, description, capacity, location_id, room_type_id } = body

    if (!name || !location_id || !room_type_id) {
      return NextResponse.json(
        {
          success: false,
          error: "name, location_id, and room_type_id are required",
        },
        { status: 400 },
      )
    }

    const { data: room, error } = await supabase
      .from("rooms")
      .insert({
        name,
        description,
        capacity: capacity || 1,
        location_id,
        room_type_id,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating room:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create room",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: room,
        message: "Room created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Create room error:", error)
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
