import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const active = searchParams.get("active")
    const roomTypeId = searchParams.get("room_type_id")

    let query = supabase
      .from("rooms")
      .select(`
        id,
        name,
        description,
        capacity,
        is_active,
        created_at,
        updated_at,
        location_id,
        room_type_id,
        location:locations (
          id,
          name,
          slug
        ),
        room_type:room_types (
          id,
          name,
          color,
          icon
        ),
        room_equipment (
          id,
          quantity,
          is_built_in,
          equipment:equipment (
            id,
            name,
            description,
            is_portable
          )
        )
      `)
      .order("name")

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (roomTypeId) {
      query = query.eq("room_type_id", roomTypeId)
    }

    if (active !== null) {
      query = query.eq("is_active", active === "true")
    }

    const { data: rooms, error } = await query

    if (error) {
      console.error("Error fetching rooms:", error)
      return NextResponse.json({ error: "Failed to fetch rooms" }, { status: 500 })
    }

    return NextResponse.json({ rooms: rooms || [] })
  } catch (error) {
    console.error("Rooms API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { location_id, room_type_id, name, description, capacity = 1, is_active = true } = body

    if (!location_id || !room_type_id || !name) {
      return NextResponse.json(
        {
          error: "Location ID, room type ID, and name are required",
        },
        { status: 400 },
      )
    }

    const { data: room, error } = await supabase
      .from("rooms")
      .insert([
        {
          location_id,
          room_type_id,
          name,
          description,
          capacity,
          is_active,
        },
      ])
      .select(`
        id,
        name,
        description,
        capacity,
        is_active,
        created_at,
        updated_at,
        location_id,
        room_type_id,
        location:locations (
          id,
          name,
          slug
        ),
        room_type:room_types (
          id,
          name,
          color,
          icon
        )
      `)
      .single()

    if (error) {
      console.error("Error creating room:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Room name already exists at this location" }, { status: 400 })
      }
      return NextResponse.json({ error: "Failed to create room" }, { status: 500 })
    }

    return NextResponse.json({ room }, { status: 201 })
  } catch (error) {
    console.error("Room creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
