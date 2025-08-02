import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const active = searchParams.get("active")

    let query = supabase.from("client_profiles").select("*").order("last_name")

    if (search) {
      query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`)
    }

    if (active !== null) {
      query = query.eq("is_active", active === "true")
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching clients:", error)
      return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Clients API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { first_name, last_name, email, phone, date_of_birth, is_active = true } = body

    if (!first_name || !last_name || !email) {
      return NextResponse.json({ error: "First name, last name, and email are required" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("client_profiles")
      .insert([
        {
          first_name,
          last_name,
          email,
          phone,
          date_of_birth,
          is_active,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating client:", error)
      return NextResponse.json({ error: "Failed to create client" }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error("Client creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
