import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const active = searchParams.get("active")

    let query = supabase.from("treatments").select("*").order("name")

    if (active !== null) {
      query = query.eq("is_active", active === "true")
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching treatments:", error)
      return NextResponse.json({ error: "Failed to fetch treatments" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Treatments API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, duration = 60, price = 0, is_active = true } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("treatments")
      .insert([
        {
          name,
          description,
          duration,
          price,
          is_active,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating treatment:", error)
      return NextResponse.json({ error: "Failed to create treatment" }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error("Treatment creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
