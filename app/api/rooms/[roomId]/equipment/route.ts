import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

const supabase = createServiceRoleClient()

export async function GET(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params

    const { data: roomEquipment, error } = await supabase
      .from("room_equipment")
      .select(`
        *,
        equipment:equipment(*)
      `)
      .eq("room_id", roomId)
      .order("is_built_in", { ascending: false })
      .order("equipment(name)")

    if (error) {
      console.error("Error fetching room equipment:", error)
      return NextResponse.json({ error: "Failed to fetch room equipment" }, { status: 500 })
    }

    return NextResponse.json({ roomEquipment })
  } catch (error) {
    console.error("Error in GET /api/rooms/[roomId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params
    const body = await request.json()
    const { equipment_id, is_built_in = true, quantity = 1 } = body

    if (!equipment_id) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    const { data: roomEquipment, error } = await supabase
      .from("room_equipment")
      .insert([
        {
          room_id: roomId,
          equipment_id,
          is_built_in,
          quantity,
        },
      ])
      .select(`
        *,
        equipment:equipment(*)
      `)
      .single()

    if (error) {
      console.error("Error assigning equipment to room:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Equipment already assigned to this room" }, { status: 409 })
      }
      return NextResponse.json({ error: "Failed to assign equipment to room" }, { status: 500 })
    }

    return NextResponse.json({ roomEquipment }, { status: 201 })
  } catch (error) {
    console.error("Error in POST /api/rooms/[roomId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params
    const body = await request.json()
    const { equipment_id, is_built_in, quantity } = body

    if (!equipment_id) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    const updates: any = {}
    if (is_built_in !== undefined) updates.is_built_in = is_built_in
    if (quantity !== undefined) updates.quantity = quantity

    const { data: roomEquipment, error } = await supabase
      .from("room_equipment")
      .update(updates)
      .eq("room_id", roomId)
      .eq("equipment_id", equipment_id)
      .select(`
        *,
        equipment:equipment(*)
      `)
      .single()

    if (error) {
      console.error("Error updating room equipment:", error)
      return NextResponse.json({ error: "Failed to update room equipment" }, { status: 500 })
    }

    return NextResponse.json({ roomEquipment })
  } catch (error) {
    console.error("Error in PUT /api/rooms/[roomId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params
    const { searchParams } = new URL(request.url)
    const equipmentId = searchParams.get("equipment_id")

    if (!equipmentId) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    const { error } = await supabase
      .from("room_equipment")
      .delete()
      .eq("room_id", roomId)
      .eq("equipment_id", equipmentId)

    if (error) {
      console.error("Error removing equipment from room:", error)
      return NextResponse.json({ error: "Failed to remove equipment from room" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in DELETE /api/rooms/[roomId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
