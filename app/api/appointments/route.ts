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
    const locationId = searchParams.get("locationId")
    const clientId = searchParams.get("clientId")
    const status = searchParams.get("status")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const limit = searchParams.get("limit")

    let query = supabaseAdmin
      .from("appointments")
      .select(`
        *,
        client:client_profiles(
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        treatment:treatments(
          id,
          name,
          duration,
          price,
          category
        ),
        location:locations(
          id,
          name,
          slug
        ),
        room:rooms(
          id,
          name,
          room_type:room_types(name)
        ),
        staff_member:users(
          id,
          first_name,
          last_name,
          email
        )
      `)
      .order("appointment_date", { ascending: true })

    // Apply filters
    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (clientId) {
      query = query.eq("client_id", clientId)
    }

    if (status) {
      query = query.eq("status", status)
    }

    if (startDate) {
      query = query.gte("appointment_date", startDate)
    }

    if (endDate) {
      query = query.lte("appointment_date", endDate)
    }

    if (limit) {
      query = query.limit(Number.parseInt(limit))
    }

    const { data: appointments, error } = await query

    if (error) {
      console.error("Error fetching appointments:", error)

      // Return empty array with success status for graceful degradation
      return NextResponse.json({
        success: true,
        data: [],
        count: 0,
        message: "No appointments data available yet",
        error: error.message,
      })
    }

    // Transform the data to ensure consistent structure
    const transformedAppointments = (appointments || []).map((appointment) => ({
      ...appointment,
      client_name: appointment.client
        ? `${appointment.client.first_name} ${appointment.client.last_name}`.trim()
        : "Unknown Client",
      treatment_name: appointment.treatment?.name || "Unknown Treatment",
      location_name: appointment.location?.name || "Unknown Location",
      room_name: appointment.room?.name || "No Room Assigned",
      staff_name: appointment.staff_member
        ? `${appointment.staff_member.first_name} ${appointment.staff_member.last_name}`.trim()
        : "No Staff Assigned",
    }))

    return NextResponse.json({
      success: true,
      data: transformedAppointments,
      count: transformedAppointments.length,
      filters: {
        locationId,
        clientId,
        status,
        startDate,
        endDate,
        limit,
      },
    })
  } catch (error) {
    console.error("Unexpected error in appointments API:", error)

    // Return empty array with success status for graceful degradation
    return NextResponse.json({
      success: true,
      data: [],
      count: 0,
      message: "Appointments system is initializing",
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate required fields
    const requiredFields = ["client_id", "treatment_id", "location_id", "appointment_date", "appointment_time"]
    const missingFields = requiredFields.filter((field) => !body[field])

    if (missingFields.length > 0) {
      return NextResponse.json(
        {
          error: "Missing required fields",
          missing: missingFields,
          success: false,
        },
        { status: 400 },
      )
    }

    const appointmentData = {
      client_id: body.client_id,
      treatment_id: body.treatment_id,
      location_id: body.location_id,
      room_id: body.room_id || null,
      staff_id: body.staff_id || null,
      appointment_date: body.appointment_date,
      appointment_time: body.appointment_time,
      duration: body.duration || 60,
      price: body.price || 0,
      status: body.status || "scheduled",
      notes: body.notes || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: appointment, error } = await supabaseAdmin
      .from("appointments")
      .insert([appointmentData])
      .select(`
        *,
        client:client_profiles(first_name, last_name, email),
        treatment:treatments(name, duration, price),
        location:locations(name)
      `)
      .single()

    if (error) {
      console.error("Error creating appointment:", error)
      return NextResponse.json(
        {
          error: "Failed to create appointment",
          details: error.message,
          success: false,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: appointment,
        message: "Appointment created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating appointment:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        success: false,
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "Appointment ID is required", success: false }, { status: 400 })
    }

    const appointmentData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    const { data: appointment, error } = await supabaseAdmin
      .from("appointments")
      .update(appointmentData)
      .eq("id", id)
      .select(`
        *,
        client:client_profiles(first_name, last_name, email),
        treatment:treatments(name, duration, price),
        location:locations(name)
      `)
      .single()

    if (error) {
      console.error("Error updating appointment:", error)
      return NextResponse.json(
        {
          error: "Failed to update appointment",
          details: error.message,
          success: false,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: appointment,
      message: "Appointment updated successfully",
    })
  } catch (error) {
    console.error("Unexpected error updating appointment:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        success: false,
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
      return NextResponse.json({ error: "Appointment ID is required", success: false }, { status: 400 })
    }

    // Soft delete by updating status
    const { data: appointment, error } = await supabaseAdmin
      .from("appointments")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error cancelling appointment:", error)
      return NextResponse.json(
        {
          error: "Failed to cancel appointment",
          details: error.message,
          success: false,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: appointment,
      message: "Appointment cancelled successfully",
    })
  } catch (error) {
    console.error("Unexpected error cancelling appointment:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        success: false,
      },
      { status: 500 },
    )
  }
}
