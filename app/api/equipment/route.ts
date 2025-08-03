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
    const category = searchParams.get("category")
    const isPortable = searchParams.get("isPortable")
    const active = searchParams.get("active")

    let query = supabaseAdmin.from("equipment").select("*").order("name", { ascending: true })

    // Apply filters
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    if (category) {
      query = query.eq("category", category)
    }

    if (isPortable !== null && isPortable !== undefined) {
      query = query.eq("is_portable", isPortable === "true")
    }

    if (active !== null && active !== undefined) {
      query = query.eq("is_active", active === "true")
    }

    const { data: equipment, error } = await query

    if (error) {
      console.error("Error fetching equipment:", error)
      return NextResponse.json({ error: "Failed to fetch equipment", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: equipment || [],
      count: equipment?.length || 0,
    })
  } catch (error) {
    console.error("Unexpected error in equipment API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const equipmentData = {
      name: body.name,
      description: body.description,
      category: body.category,
      is_portable: body.is_portable || false,
      is_active: body.is_active !== false, // Default to true
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: equipment, error } = await supabaseAdmin.from("equipment").insert([equipmentData]).select().single()

    if (error) {
      console.error("Error creating equipment:", error)
      return NextResponse.json({ error: "Failed to create equipment", details: error.message }, { status: 500 })
    }

    return NextResponse.json(
      {
        success: true,
        data: equipment,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    const equipmentData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    const { data: equipment, error } = await supabaseAdmin
      .from("equipment")
      .update(equipmentData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating equipment:", error)
      return NextResponse.json({ error: "Failed to update equipment", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: equipment,
    })
  } catch (error) {
    console.error("Unexpected error updating equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    // Soft delete by setting is_active to false
    const { data: equipment, error } = await supabaseAdmin
      .from("equipment")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting equipment:", error)
      return NextResponse.json({ error: "Failed to delete equipment", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Equipment deleted successfully",
      data: equipment,
    })
  } catch (error) {
    console.error("Unexpected error deleting equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
