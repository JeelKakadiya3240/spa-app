import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Clients API called")

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const membership_type = searchParams.get("membership_type")
    const include_inactive = searchParams.get("include_inactive") === "true"
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    let query = supabase
      .from("client_profiles")
      .select(`
        id,
        full_name,
        email,
        phone,
        date_of_birth,
        membership_type,
        membership_number,
        emergency_contact_name,
        emergency_contact_phone,
        medical_conditions,
        allergies,
        marketing_consent,
        total_visits,
        last_visit,
        is_active,
        created_at,
        updated_at
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`)
    }

    if (membership_type) {
      query = query.eq("membership_type", membership_type)
    }

    const { data: clients, error, count } = await query

    if (error) {
      console.error("❌ [DEBUG] Supabase error:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch clients",
          details: error.message,
          supabase_error: error,
        },
        { status: 500 },
      )
    }

    console.log("✅ [DEBUG] Clients fetched successfully:", clients?.length || 0)

    // Process clients data
    const processedClients = (clients || []).map((client) => ({
      id: client.id,
      full_name: client.full_name,
      email: client.email,
      phone: client.phone,
      date_of_birth: client.date_of_birth,
      membership_type: client.membership_type,
      membership_number: client.membership_number,
      emergency_contact_name: client.emergency_contact_name,
      emergency_contact_phone: client.emergency_contact_phone,
      medical_conditions: client.medical_conditions,
      allergies: client.allergies,
      marketing_consent: client.marketing_consent,
      total_visits: client.total_visits || 0,
      last_visit: client.last_visit,
      is_active: client.is_active,
      created_at: client.created_at,
      updated_at: client.updated_at,
    }))

    // Get membership type distribution
    const membershipDistribution = processedClients.reduce(
      (acc, client) => {
        const type = client.membership_type || "None"
        acc[type] = (acc[type] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    return NextResponse.json({
      success: true,
      clients: processedClients,
      total_count: count || processedClients.length,
      membership_distribution: membershipDistribution,
      pagination: {
        limit,
        offset,
        has_more: (count || 0) > offset + limit,
      },
      filters_applied: {
        search,
        membership_type,
        include_inactive,
      },
    })
  } catch (error) {
    console.error("❌ [DEBUG] Clients API error:", error)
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
      full_name,
      email,
      phone,
      date_of_birth,
      membership_type,
      emergency_contact_name,
      emergency_contact_phone,
      medical_conditions,
      allergies,
      marketing_consent = false,
    } = body

    if (!full_name || !email) {
      return NextResponse.json(
        {
          success: false,
          error: "full_name and email are required",
        },
        { status: 400 },
      )
    }

    // Check if client with this email already exists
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
          error: "Client with this email already exists",
          existing_client_id: existingClient.id,
        },
        { status: 409 },
      )
    }

    // Generate membership number if membership type is provided
    let membership_number = null
    if (membership_type && membership_type !== "none") {
      const timestamp = Date.now().toString().slice(-6)
      const prefix = membership_type.substring(0, 3).toUpperCase()
      membership_number = `${prefix}${timestamp}`
    }

    const { data: client, error } = await supabase
      .from("client_profiles")
      .insert({
        full_name,
        email,
        phone,
        date_of_birth,
        membership_type: membership_type || "none",
        membership_number,
        emergency_contact_name,
        emergency_contact_phone,
        medical_conditions,
        allergies,
        marketing_consent,
        total_visits: 0,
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
        client,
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
