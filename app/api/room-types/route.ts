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
        updated_at,
        rooms(
          id,
          name,
          location_id,
          is_active,
          location:locations(
            id,
            name,
            slug
          )
        )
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

    // Process room types to include room counts and location distribution
    const processedRoomTypes = (roomTypes || []).map((roomType) => {
      const activeRooms = (roomType.rooms || []).filter((room) => room.is_active)
      const locationDistribution = activeRooms.reduce(
        (acc, room) => {
          const locationName = room.location?.name || "Unknown"
          acc[locationName] = (acc[locationName] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      )

      return {
        id: roomType.id,
        name: roomType.name,
        description: roomType.description,
        color: roomType.color,
        icon: roomType.icon,
        is_active: roomType.is_active,
        total_rooms: activeRooms.length,
        location_distribution: locationDistribution,
        available_locations: Object.keys(locationDistribution),
        created_at: roomType.created_at,
        updated_at: roomType.updated_at,
      }
    })

    return NextResponse.json({
      success: true,
      room_types: processedRoomTypes,
      total_count: processedRoomTypes.length,
      total_rooms_across_all_types: processedRoomTypes.reduce((sum, rt) => sum + rt.total_rooms, 0),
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
        color: color || "#3B82F6", // Default blue color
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
        room_type: roomType,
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

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, description, color, icon, is_active } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
        },
        { status: 400 },
      )
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (color !== undefined) updateData.color = color
    if (icon !== undefined) updateData.icon = icon
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: roomType, error } = await supabase
      .from("room_types")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating room type:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update room type",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      room_type: roomType,
      message: "Room type updated successfully",
    })
  } catch (error) {
    console.error("Update room type error:", error)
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

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
        },
        { status: 400 },
      )
    }

    // Soft delete by setting is_active to false
    const { data: roomType, error } = await supabase
      .from("room_types")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting room type:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to delete room type",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      room_type: roomType,
      message: "Room type deleted successfully",
    })
  } catch (error) {
    console.error("Delete room type error:", error)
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
