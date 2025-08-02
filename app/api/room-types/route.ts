import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

const supabase = createServiceRoleClient()

export async function GET() {
  try {
    const { data: roomTypes, error } = await supabase.from("room_types").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching room types:", error)
      return NextResponse.json({ error: "Failed to fetch room types" }, { status: 500 })
    }

    return NextResponse.json({ roomTypes })
  } catch (error) {
    console.error("Error in GET /api/room-types:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, color, default_capacity } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const { data: roomType, error } = await supabase
      .from("room_types")
      .insert([
        {
          name: name.trim(),
          description: description?.trim() || null,
          color: color || "#6366f1",
          default_capacity: default_capacity || 1,
          is_active: true,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating room type:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Room type name already exists" }, { status: 409 })
      }
      return NextResponse.json({ error: "Failed to create room type" }, { status: 500 })
    }

    return NextResponse.json({ roomType }, { status: 201 })
  } catch (error) {
    console.error("Error in POST /api/room-types:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
