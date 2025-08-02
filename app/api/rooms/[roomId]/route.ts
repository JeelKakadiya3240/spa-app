import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

const supabase = createServiceRoleClient()

export async function GET(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params

    const { data: room, error } = await supabase
      .from("rooms")
      .select(`
        *,
        room_type:room_types(*),
        location:locations(id, name, slug),
        room_equipment(
          id,
          quantity,
          is_built_in,
          equipment:equipment(*)
        )
      `)
      .eq("id", roomId)
      .single()

    if (error) {
      console.error("Error fetching room:", error)
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "Room not found" }, { status: 404 })
      }
      return NextResponse.json({ error: "Failed to fetch room" }, { status: 500 })
    }

    return NextResponse.json({ room })
  } catch (error) {
    console.error("Error in GET /api/rooms/[roomId]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params
    const body = await request.json()
    const { name, description, room_type_id, capacity, is_active } = body

    const updates: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updates.name = name.trim()
    if (description !== undefined) updates.description = description?.trim() || null
    if (room_type_id !== undefined) updates.room_type_id = room_type_id
    if (capacity !== undefined) updates.capacity = capacity
    if (is_active !== undefined) updates.is_active = is_active

    const { data: room, error } = await supabase
      .from("rooms")
      .update(updates)
      .eq("id", roomId)
      .select(`
        *,
        room_type:room_types(*),
        location:locations(id, name, slug)
      `)
      .single()

    if (error) {
      console.error("Error updating room:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Room name already exists at this location" }, { status: 409 })
      }
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "Room not found" }, { status: 404 })
      }
      return NextResponse.json({ error: "Failed to update room" }, { status: 500 })
    }

    return NextResponse.json({ room })
  } catch (error) {
    console.error("Error in PUT /api/rooms/[roomId]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params

    // Check if room has any bookings
    const { data: bookings } = await supabase.from("room_bookings").select("id").eq("room_id", roomId).limit(1)

    if (bookings && bookings.length > 0) {
      return NextResponse.json({ error: "Cannot delete room with existing bookings" }, { status: 409 })
    }

    const { error } = await supabase.from("rooms").delete().eq("id", roomId)

    if (error) {
      console.error("Error deleting room:", error)
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "Room not found" }, { status: 404 })
      }
      return NextResponse.json({ error: "Failed to delete room" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in DELETE /api/rooms/[roomId]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
