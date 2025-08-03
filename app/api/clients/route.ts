import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const active = searchParams.get("active")
    const location_id = searchParams.get("location_id")
    const limit = searchParams.get("limit")
    const offset = searchParams.get("offset")

    let query = supabase
      .from("client_profiles")
      .select(`
        id,
        first_name,
        last_name,
        full_name,
        email,
        phone,
        membership_number,
        qr_code,
        date_of_birth,
        preferred_location_id,
        is_active,
        total_visits,
        last_visit,
        created_at,
        updated_at,
        address,
        city,
        state,
        zip_code,
        emergency_contact_name,
        emergency_contact_phone,
        medical_conditions,
        allergies,
        medications,
        marketing_consent
      `)
      .order("created_at", { ascending: false })

    if (active !== null) {
      query = query.eq("is_active", active === "true")
    }

    if (location_id) {
      query = query.eq("preferred_location_id", location_id)
    }

    if (search) {
      query = query.or(`
        first_name.ilike.%${search}%,
        last_name.ilike.%${search}%,
        full_name.ilike.%${search}%,
        email.ilike.%${search}%,
        phone.ilike.%${search}%,
        membership_number.ilike.%${search}%
      `)
    }

    if (limit) {
      query = query.limit(Number.parseInt(limit))
    }

    if (offset) {
      query = query.range(Number.parseInt(offset), Number.parseInt(offset) + (Number.parseInt(limit || "50") - 1))
    }

    const { data: clients, error } = await query

    if (error) {
      console.error("Error fetching clients:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch clients",
        },
        { status: 500 },
      )
    }

    // Get total count for pagination
    const { count, error: countError } = await supabase
      .from("client_profiles")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true)

    return NextResponse.json({
      success: true,
      clients: clients || [],
      count: clients?.length || 0,
      total: count || 0,
    })
  } catch (error) {
    console.error("Clients API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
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
      preferred_location_id,
      address,
      city,
      state,
      zip_code,
      emergency_contact_name,
      emergency_contact_phone,
      medical_conditions,
      allergies,
      medications,
      marketing_consent = false,
    } = body

    if (!first_name || !last_name || !email || !phone) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          required: ["first_name", "last_name", "email", "phone"],
        },
        { status: 400 },
      )
    }

    // Check for existing client with same email
    const { data: existingClient, error: checkError } = await supabase
      .from("client_profiles")
      .select("id, email")
      .eq("email", email)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Error checking existing client:", checkError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to check existing client",
        },
        { status: 500 },
      )
    }

    if (existingClient) {
      return NextResponse.json(
        {
          success: false,
          error: "A client with this email already exists",
          existing_client: existingClient,
        },
        { status: 409 },
      )
    }

    // Generate membership number and QR code
    const year = new Date().getFullYear()
    const randomNum = Math.floor(Math.random() * 1000000)
      .toString()
      .padStart(6, "0")
    const membership_number = `SPA-${year}-${randomNum}`
    const qr_code = `QR-${membership_number}`

    const { data: client, error: clientError } = await supabase
      .from("client_profiles")
      .insert({
        first_name,
        last_name,
        full_name: `${first_name} ${last_name}`,
        email,
        phone,
        membership_number,
        qr_code,
        date_of_birth: date_of_birth || null,
        preferred_location_id: preferred_location_id || null,
        address: address || null,
        city: city || null,
        state: state || null,
        zip_code: zip_code || null,
        emergency_contact_name: emergency_contact_name || null,
        emergency_contact_phone: emergency_contact_phone || null,
        medical_conditions: medical_conditions || null,
        allergies: allergies || null,
        medications: medications || null,
        marketing_consent,
        is_active: true,
        total_visits: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (clientError) {
      console.error("Error creating client:", clientError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create client",
          details: clientError.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        client,
        message: "Client created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Client creation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Client ID is required",
        },
        { status: 400 },
      )
    }

    // Update full_name if first_name or last_name changed
    if (updates.first_name || updates.last_name) {
      const { data: currentClient } = await supabase
        .from("client_profiles")
        .select("first_name, last_name")
        .eq("id", id)
        .single()

      if (currentClient) {
        const firstName = updates.first_name || currentClient.first_name
        const lastName = updates.last_name || currentClient.last_name
        updates.full_name = `${firstName} ${lastName}`
      }
    }

    const { data: client, error } = await supabase
      .from("client_profiles")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating client:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update client",
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      client,
      message: "Client updated successfully",
    })
  } catch (error) {
    console.error("Client update error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Client ID is required",
        },
        { status: 400 },
      )
    }

    // Soft delete by setting is_active to false
    const { data: client, error } = await supabase
      .from("client_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting client:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to delete client",
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      client,
      message: "Client deleted successfully",
    })
  } catch (error) {
    console.error("Client deletion error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
