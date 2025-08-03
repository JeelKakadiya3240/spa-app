import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const treatmentId = searchParams.get("treatment_id")

    let query = supabase
      .from("rooms")
      .select(`
        id,
        name,
        capacity,
        location_id,
        room_type_id,
        description,
        is_active,
        created_at,
        updated_at,
        room_types(
          id,
          name,
          description,
          color,
          icon
        ),
        locations(
          id,
          name,
          slug
        ),
        room_equipment(
          id,
          equipment_id,
          quantity,
          is_built_in,
          equipment(
            id,
            name,
            description,
            is_portable
          )
        )
      `)
      .eq("is_active", true)

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: rooms, error } = await query.order("name")

    if (error) {
      console.error("Error fetching rooms:", error)
      return NextResponse.json({ error: "Failed to fetch rooms" }, { status: 500 })
    }

    // If treatment_id is provided, filter rooms that have required equipment
    let filteredRooms = rooms || []

    if (treatmentId && rooms) {
      // Get treatment equipment requirements
      const { data: requirements } = await supabase
        .from("treatment_equipment_requirements")
        .select("equipment_id")
        .eq("treatment_id", treatmentId)

      if (requirements && requirements.length > 0) {
        const requiredEquipmentIds = requirements.map((r) => r.equipment_id)

        filteredRooms = rooms.filter((room) => {
          const roomEquipmentIds = room.room_equipment?.map((re: any) => re.equipment.id) || []
          return requiredEquipmentIds.every((reqId) => roomEquipmentIds.includes(reqId))
        })
      }
    }

    return NextResponse.json({
      success: true,
      rooms: filteredRooms,
      count: filteredRooms.length,
      total_available: rooms?.length || 0,
    })
  } catch (error) {
    console.error("Rooms API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, location_id, room_type_id, capacity, description } = body

    if (!name || !location_id || !room_type_id) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const { data: room, error } = await supabase
      .from("rooms")
      .insert({
        name,
        location_id,
        room_type_id,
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
      return NextResponse.json({ error: "Failed to create room" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      room,
    })
  } catch (error) {
    console.error("Room creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
