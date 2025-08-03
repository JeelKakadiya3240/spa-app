import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const portable = searchParams.get("portable")
    const active = searchParams.get("active")

    let query = supabase
      .from("equipment")
      .select(`
        id,
        name,
        description,
        is_portable,
        is_active,
        created_at,
        updated_at
      `)
      .order("name")

    if (portable !== null) {
      query = query.eq("is_portable", portable === "true")
    }

    if (active !== null) {
      query = query.eq("is_active", active === "true")
    }

    const { data: equipment, error } = await query

    if (error) {
      console.error("Error fetching equipment:", error)
      return NextResponse.json({ error: "Failed to fetch equipment" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      equipment: equipment || [],
      count: equipment?.length || 0,
    })
  } catch (error) {
    console.error("Equipment API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, is_portable = false, is_active = true } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const { data: equipment, error } = await supabase
      .from("equipment")
      .insert({
        name,
        description,
        is_portable,
        is_active,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating equipment:", error)
      return NextResponse.json({ error: "Failed to create equipment" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      equipment,
    })
  } catch (error) {
    console.error("Equipment creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
