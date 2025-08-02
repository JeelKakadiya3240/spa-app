import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const limit = Number.parseInt(searchParams.get("limit") || "50")

    let query = supabase
      .from("client_profiles")
      .select(`
        id,
        full_name,
        email,
        phone,
        date_of_birth,
        emergency_contact_name,
        emergency_contact_phone,
        is_active,
        created_at,
        updated_at
      `)
      .eq("is_active", true)
      .order("full_name")
      .limit(limit)

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`)
    }

    const { data: clients, error } = await query

    if (error) {
      console.error("Error fetching clients:", error)
      return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      clients: clients || [],
    })
  } catch (error) {
    console.error("Clients API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { full_name, email, phone, date_of_birth, emergency_contact_name, emergency_contact_phone } = body

    if (!full_name || !email || !phone) {
      return NextResponse.json({ error: "Missing required fields: full_name, email, phone" }, { status: 400 })
    }

    // Check if client already exists
    const { data: existingClient } = await supabase.from("client_profiles").select("id").eq("email", email).single()

    if (existingClient) {
      return NextResponse.json({ error: "Client with this email already exists" }, { status: 409 })
    }

    const { data: client, error } = await supabase
      .from("client_profiles")
      .insert({
        full_name,
        email,
        phone,
        date_of_birth: date_of_birth || null,
        emergency_contact_name: emergency_contact_name || null,
        emergency_contact_phone: emergency_contact_phone || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating client:", error)
      return NextResponse.json({ error: "Failed to create client" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      client,
    })
  } catch (error) {
    console.error("Client creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
