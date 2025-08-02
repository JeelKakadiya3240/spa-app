import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { data: roomTypes, error } = await supabase.from("room_types").select("*").order("name")

    if (error) {
      console.error("Error fetching room types:", error)
      return NextResponse.json({ error: "Failed to fetch room types" }, { status: 500 })
    }

    return NextResponse.json(roomTypes)
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, color, capacity_min, capacity_max } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const { data: roomType, error } = await supabase
      .from("room_types")
      .insert([
        {
          name,
          description,
          color,
          capacity_min: capacity_min || 1,
          capacity_max: capacity_max || 10,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating room type:", error)
      return NextResponse.json({ error: "Failed to create room type" }, { status: 500 })
    }

    return NextResponse.json(roomType, { status: 201 })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
