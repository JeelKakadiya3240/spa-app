import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")
    const roomTypeId = searchParams.get("roomTypeId")
    const search = searchParams.get("search")
    const active = searchParams.get("active")

    let query = supabaseAdmin
      .from("rooms")
      .select(`
        *,
        location:locations(
          id,
          name,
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
        )
      `)
      .order("name", { ascending: true })

    // Apply filters
    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (roomTypeId) {
      query = query.eq("room_type_id", roomTypeId)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    if (active !== null && active !== undefined) {
      query = query.eq("is_active", active === "true")
    }

    const { data: rooms, error } = await query

    if (error) {
      console.error("Error fetching rooms:", error)
      return NextResponse.json({ error: "Failed to fetch rooms", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: rooms || [],
      count: rooms?.length || 0,
    })
  } catch (error) {
    console.error("Unexpected error in rooms API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const roomData = {
      location_id: body.location_id,
      room_type_id: body.room_type_id,
      name: body.name,
      description: body.description,
      capacity: body.capacity || 1,
      is_active: body.is_active !== false, // Default to true
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: room, error } = await supabaseAdmin
      .from("rooms")
      .insert([roomData])
      .select(`
        *,
        location:locations(
          id,
          name,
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
        )
      `)
      .single()

    if (error) {
      console.error("Error creating room:", error)
      return NextResponse.json({ error: "Failed to create room", details: error.message }, { status: 500 })
    }

    return NextResponse.json(
      {
        success: true,
        data: room,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating room:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "Room ID is required" }, { status: 400 })
    }

    const roomData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    const { data: room, error } = await supabaseAdmin
      .from("rooms")
      .update(roomData)
      .eq("id", id)
      .select(`
        *,
        location:locations(
          id,
          name,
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
        )
      `)
      .single()

    if (error) {
      console.error("Error updating room:", error)
      return NextResponse.json({ error: "Failed to update room", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: room,
    })
  } catch (error) {
    console.error("Unexpected error updating room:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Room ID is required" }, { status: 400 })
    }

    // Soft delete by setting is_active to false
    const { data: room, error } = await supabaseAdmin
      .from("rooms")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting room:", error)
      return NextResponse.json({ error: "Failed to delete room", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Room deleted successfully",
      data: room,
    })
  } catch (error) {
    console.error("Unexpected error deleting room:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
