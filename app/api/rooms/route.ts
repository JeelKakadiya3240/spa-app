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
        location:locations(
          id,
          name,
          slug,
          address,
          city,
          state
        ),
        room_type:room_types(
          id,
          name,
          description,
          color,
          icon
        ),
        room_equipment(
          id,
          equipment_id,
          quantity,
          equipment:equipment(
            id,
            name,
            description,
            category
          )
        )
      `)
      .order("location_id")
      .order("name")

    // Apply filters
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

    // Process rooms to include equipment summary
    const processedRooms = (rooms || []).map((room) => {
      const equipment = (room.room_equipment || []).map((re) => ({
        equipment_id: re.equipment_id,
        name: re.equipment?.name,
        description: re.equipment?.description,
        category: re.equipment?.category,
        quantity: re.quantity,
      }))

      return {
        id: room.id,
        name: room.name,
        description: room.description,
        capacity: room.capacity,
        is_active: room.is_active,
        location_id: room.location_id,
        room_type_id: room.room_type_id,
        location: room.location,
        room_type: room.room_type,
        equipment,
        equipment_count: equipment.length,
        created_at: room.created_at,
        updated_at: room.updated_at,
      }
    })

    // Group by location for easier frontend consumption
    const roomsByLocation = processedRooms.reduce(
      (acc, room) => {
        const locationName = room.location?.name || "Unknown Location"
        if (!acc[locationName]) {
          acc[locationName] = {
            location: room.location,
            rooms: [],
          }
        }
        acc[locationName].rooms.push(room)
        return acc
      },
      {} as Record<string, any>,
    )

    // Group by room type
    const roomsByType = processedRooms.reduce(
      (acc, room) => {
        const typeName = room.room_type?.name || "Unknown Type"
        if (!acc[typeName]) {
          acc[typeName] = {
            room_type: room.room_type,
            rooms: [],
          }
        }
        acc[typeName].rooms.push(room)
        return acc
      },
      {} as Record<string, any>,
    )

    return NextResponse.json({
      success: true,
      rooms: processedRooms,
      rooms_by_location: roomsByLocation,
      rooms_by_type: roomsByType,
      total_count: processedRooms.length,
      filters_applied: {
        location_id: location_id ? Number.parseInt(location_id) : null,
        room_type_id: room_type_id ? Number.parseInt(room_type_id) : null,
        include_inactive,
      },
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
    const { name, description, capacity, location_id, room_type_id, equipment = [] } = body

    if (!name || !location_id || !room_type_id) {
      return NextResponse.json(
        {
          success: false,
          error: "name, location_id, and room_type_id are required",
        },
        { status: 400 },
      )
    }

    // Create the room
    const { data: room, error: roomError } = await supabase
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

    if (roomError) {
      console.error("Error creating room:", roomError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create room",
          details: roomError.message,
        },
        { status: 500 },
      )
    }

    // Add equipment if provided
    if (equipment.length > 0) {
      const equipmentData = equipment.map((eq: any) => ({
        room_id: room.id,
        equipment_id: eq.equipment_id,
        quantity: eq.quantity || 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: equipmentError } = await supabase.from("room_equipment").insert(equipmentData)

      if (equipmentError) {
        console.error("Error adding room equipment:", equipmentError)
        // Don't fail the entire operation, but log the error
      }
    }

    // Fetch the complete room with all relationships
    const { data: completeRoom, error: fetchError } = await supabase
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
        location:locations(
          id,
          name,
          slug,
          address,
          city,
          state
        ),
        room_type:room_types(
          id,
          name,
          description,
          color,
          icon
        ),
        room_equipment(
          id,
          equipment_id,
          quantity,
          equipment:equipment(
            id,
            name,
            description,
            category
          )
        )
      `)
      .eq("id", room.id)
      .single()

    if (fetchError) {
      console.error("Error fetching complete room:", fetchError)
      // Return the basic room if we can't fetch the complete one
    }

    return NextResponse.json(
      {
        success: true,
        room: completeRoom || room,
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
