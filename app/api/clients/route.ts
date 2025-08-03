import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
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
        preferred_therapist,
        marketing_consent,
        total_visits,
        total_spent,
        last_visit,
        is_active,
        created_at,
        updated_at,
        appointments(
          id,
          appointment_date,
          status,
          total_amount,
          treatment:treatments(
            id,
            name
          )
        )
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

    // Process clients to include appointment statistics
    const processedClients = (clients || []).map((client) => {
      const appointments = client.appointments || []
      const completedAppointments = appointments.filter((apt) => apt.status === "completed")
      const upcomingAppointments = appointments.filter((apt) => apt.status === "confirmed")
      const totalSpentCalculated = completedAppointments.reduce((sum, apt) => sum + (apt.total_amount || 0), 0)

      return {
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
        preferred_therapist: client.preferred_therapist,
        marketing_consent: client.marketing_consent,
        total_visits: client.total_visits || appointments.length,
        total_spent: client.total_spent || totalSpentCalculated,
        last_visit: client.last_visit,
        is_active: client.is_active,
        appointment_stats: {
          total_appointments: appointments.length,
          completed_appointments: completedAppointments.length,
          upcoming_appointments: upcomingAppointments.length,
          last_appointment_date: appointments.length > 0 ? appointments[0].appointment_date : null,
        },
        created_at: client.created_at,
        updated_at: client.updated_at,
      }
    })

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
      full_name,
      email,
      phone,
      date_of_birth,
      membership_type,
      emergency_contact_name,
      emergency_contact_phone,
      medical_conditions,
      allergies,
      preferred_therapist,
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
        preferred_therapist,
        marketing_consent,
        total_visits: 0,
        total_spent: 0,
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

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      id,
      full_name,
      email,
      phone,
      date_of_birth,
      membership_type,
      emergency_contact_name,
      emergency_contact_phone,
      medical_conditions,
      allergies,
      preferred_therapist,
      marketing_consent,
      is_active,
    } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
        },
        { status: 400 },
      )
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (full_name !== undefined) updateData.full_name = full_name
    if (email !== undefined) updateData.email = email
    if (phone !== undefined) updateData.phone = phone
    if (date_of_birth !== undefined) updateData.date_of_birth = date_of_birth
    if (membership_type !== undefined) updateData.membership_type = membership_type
    if (emergency_contact_name !== undefined) updateData.emergency_contact_name = emergency_contact_name
    if (emergency_contact_phone !== undefined) updateData.emergency_contact_phone = emergency_contact_phone
    if (medical_conditions !== undefined) updateData.medical_conditions = medical_conditions
    if (allergies !== undefined) updateData.allergies = allergies
    if (preferred_therapist !== undefined) updateData.preferred_therapist = preferred_therapist
    if (marketing_consent !== undefined) updateData.marketing_consent = marketing_consent
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: client, error } = await supabase
      .from("client_profiles")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating client:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update client",
          details: error.message,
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
    console.error("Update client error:", error)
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

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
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
          details: error.message,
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
    console.error("Delete client error:", error)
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
