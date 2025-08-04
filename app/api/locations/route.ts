import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()

    const { data: locations, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching locations:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(locations || [])
  } catch (error) {
    console.error("Error in locations API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, slug, address, city, state, zip_code, phone, email } = body

    if (!name || !slug || !city || !state) {
      return NextResponse.json({ error: "Missing required fields: name, slug, city, state" }, { status: 400 })
    }

    const supabase = createClient()

    const { data: location, error } = await supabase
      .from("locations")
      .insert({
        name,
        slug,
        address,
        city,
        state,
        zip_code,
        phone,
        email,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(location, { status: 201 })
  } catch (error) {
    console.error("Error in locations POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
