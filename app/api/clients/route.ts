import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const location_id = searchParams.get("location_id")
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("client_profiles")
      .select(`
        id,
        first_name,
        last_name,
        email,
        phone,
        date_of_birth,
        emergency_contact_name,
        emergency_contact_phone,
        medical_conditions,
        allergies,
        medications,
        marketing_consent,
        is_active,
        created_at,
        updated_at
      `)
      .order("last_name")
      .order("first_name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`,
      )
    }

    const { data: clients, error } = await query

    if (error) {
      console.error("Error fetching clients:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch clients",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: clients || [],
      count: clients?.length || 0,
      message: `Found ${clients?.length || 0} clients`,
    })
  } catch (error) {
    console.error("Clients API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      first_name,
      last_name,
      email,
      phone,
      date_of_birth,
      emergency_contact_name,
      emergency_contact_phone,
      medical_conditions,
      allergies,
      medications,
      marketing_consent,
    } = body

    if (!first_name || !last_name || !email) {
      return NextResponse.json(
        {
          success: false,
          error: "first_name, last_name, and email are required",
        },
        { status: 400 },
      )
    }

    const { data: client, error } = await supabase
      .from("client_profiles")
      .insert({
        first_name,
        last_name,
        email,
        phone,
        date_of_birth,
        emergency_contact_name,
        emergency_contact_phone,
        medical_conditions,
        allergies,
        medications,
        marketing_consent: marketing_consent || false,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating client:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create client",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: client,
        message: "Client created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Create client error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
