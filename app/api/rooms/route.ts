import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")

    const supabase = createClient()

    let query = supabase.from("rooms").select("*").eq("is_active", true).order("name")

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: rooms, error } = await query

    if (error) {
      console.error("Error fetching rooms:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(rooms || [])
  } catch (error) {
    console.error("Error in rooms API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { location_id, name, room_type, capacity, description } = body

    if (!location_id || !name || !room_type) {
      return NextResponse.json({ error: "Missing required fields: location_id, name, room_type" }, { status: 400 })
    }

    const supabase = createClient()

    const { data: room, error } = await supabase
      .from("rooms")
      .insert({
        location_id,
        name,
        room_type,
        capacity: capacity || 1,
        description,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating room:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(room, { status: 201 })
  } catch (error) {
    console.error("Error in rooms POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
