import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { data: roomTypes, error } = await supabase
      .from("room_types")
      .select(`
        id,
        name,
        description,
        color,
        icon,
        is_active,
        created_at,
        updated_at
      `)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching room types:", error)
      return NextResponse.json({ error: "Failed to fetch room types" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      room_types: roomTypes || [],
      count: roomTypes?.length || 0,
    })
  } catch (error) {
    console.error("Room types API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, color, icon } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const { data: roomType, error } = await supabase
      .from("room_types")
      .insert({
        name,
        description,
        color: color || "#3B82F6",
        icon: icon || "bed",
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating room type:", error)
      return NextResponse.json({ error: "Failed to create room type" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      room_type: roomType,
    })
  } catch (error) {
    console.error("Room type creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
