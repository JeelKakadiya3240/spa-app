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
    const search = searchParams.get("search")
    const active = searchParams.get("active")
    const allowsMultiple = searchParams.get("allowsMultiple")

    let query = supabaseAdmin.from("room_types").select("*").order("name", { ascending: true })

    // Apply filters
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    if (active !== null && active !== undefined) {
      query = query.eq("is_active", active === "true")
    }

    if (allowsMultiple !== null && allowsMultiple !== undefined) {
      query = query.eq("allows_multiple_rooms", allowsMultiple === "true")
    }

    const { data: roomTypes, error } = await query

    if (error) {
      console.error("Error fetching room types:", error)
      return NextResponse.json({ error: "Failed to fetch room types", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: roomTypes || [],
      count: roomTypes?.length || 0,
    })
  } catch (error) {
    console.error("Unexpected error in room types API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const roomTypeData = {
      name: body.name,
      description: body.description,
      color: body.color || "#3B82F6",
      icon: body.icon || "square",
      allows_multiple_rooms: body.allows_multiple_rooms || false,
      is_active: body.is_active !== false, // Default to true
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: roomType, error } = await supabaseAdmin.from("room_types").insert([roomTypeData]).select().single()

    if (error) {
      console.error("Error creating room type:", error)
      return NextResponse.json({ error: "Failed to create room type", details: error.message }, { status: 500 })
    }

    return NextResponse.json(
      {
        success: true,
        data: roomType,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating room type:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "Room type ID is required" }, { status: 400 })
    }

    const roomTypeData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    const { data: roomType, error } = await supabaseAdmin
      .from("room_types")
      .update(roomTypeData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating room type:", error)
      return NextResponse.json({ error: "Failed to update room type", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: roomType,
    })
  } catch (error) {
    console.error("Unexpected error updating room type:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Room type ID is required" }, { status: 400 })
    }

    // Soft delete by setting is_active to false
    const { data: roomType, error } = await supabaseAdmin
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
      return NextResponse.json({ error: "Failed to delete room type", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Room type deleted successfully",
      data: roomType,
    })
  } catch (error) {
    console.error("Unexpected error deleting room type:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
