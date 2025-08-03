import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")
    const clientId = searchParams.get("clientId")
    const status = searchParams.get("status")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    const supabase = createClient()

    // Build the query with proper joins
    let query = supabase.from("appointments").select(`
        *,
        client_profiles (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        treatments (
          id,
          name,
          duration,
          price,
          treatment_categories (
            name,
            color
          )
        ),
        locations (
          id,
          name,
          slug
        ),
        rooms (
          id,
          name,
          room_types (
            name
          )
        ),
        users (
          id,
          first_name,
          last_name,
          email
        )
      `)

    // Apply filters if provided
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

    // Order by appointment date, most recent first
    query = query.order("appointment_date", { ascending: false })

    const { data: appointments, error } = await query

    if (error) {
      console.error("Error fetching appointments:", error)

      // Return empty array instead of error for better UX
      return NextResponse.json({
        success: true,
        appointments: [],
        count: 0,
        message: "No appointments found or database connection issue",
      })
    }

    // Transform the data to ensure consistent structure
    const transformedAppointments =
      appointments?.map((appointment) => ({
        id: appointment.id,
        appointment_date: appointment.appointment_date,
        appointment_time: appointment.appointment_time,
        duration: appointment.duration,
        status: appointment.status || "scheduled",
        notes: appointment.notes,
        total_price: appointment.total_price,
        created_at: appointment.created_at,
        updated_at: appointment.updated_at,
        client: appointment.client_profiles
          ? {
              id: appointment.client_profiles.id,
              name: `${appointment.client_profiles.first_name || ""} ${appointment.client_profiles.last_name || ""}`.trim(),
              email: appointment.client_profiles.email,
              phone: appointment.client_profiles.phone,
            }
          : null,
        treatment: appointment.treatments
          ? {
              id: appointment.treatments.id,
              name: appointment.treatments.name,
              duration: appointment.treatments.duration,
              price: appointment.treatments.price,
              category: appointment.treatments.treatment_categories?.name || "General",
            }
          : null,
        location: appointment.locations
          ? {
              id: appointment.locations.id,
              name: appointment.locations.name,
              slug: appointment.locations.slug,
            }
          : null,
        room: appointment.rooms
          ? {
              id: appointment.rooms.id,
              name: appointment.rooms.name,
              type: appointment.rooms.room_types?.name || "Standard",
            }
          : null,
        staff: appointment.users
          ? {
              id: appointment.users.id,
              name: `${appointment.users.first_name || ""} ${appointment.users.last_name || ""}`.trim(),
              email: appointment.users.email,
            }
          : null,
      })) || []

    return NextResponse.json({
      success: true,
      appointments: transformedAppointments,
      count: transformedAppointments.length,
      filters: {
        locationId,
        clientId,
        status,
        startDate,
        endDate,
      },
    })
  } catch (error) {
    console.error("Unexpected error in appointments API:", error)

    // Return graceful fallback instead of 500 error
    return NextResponse.json(
      {
        success: false,
        appointments: [],
        count: 0,
        error: "Unable to fetch appointments at this time",
        message: "Please try again later or contact support if the issue persists",
      },
      { status: 200 },
    ) // Return 200 instead of 500 for better UX
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      client_id,
      treatment_id,
      location_id,
      room_id,
      staff_id,
      appointment_date,
      appointment_time,
      duration,
      notes,
      total_price,
    } = body

    // Validate required fields
    if (!client_id || !treatment_id || !location_id || !appointment_date || !appointment_time) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          required: ["client_id", "treatment_id", "location_id", "appointment_date", "appointment_time"],
        },
        { status: 400 },
      )
    }

    const supabase = createClient()

    // Check for scheduling conflicts if room is specified
    if (room_id) {
      const { data: conflicts } = await supabase
        .from("appointments")
        .select("id")
        .eq("room_id", room_id)
        .eq("appointment_date", appointment_date)
        .eq("status", "scheduled")
        .gte("appointment_time", appointment_time)
        .lt("appointment_time", `${appointment_time}+${duration || 60} minutes`)

      if (conflicts && conflicts.length > 0) {
        return NextResponse.json(
          {
            success: false,
            error: "Room is not available at the requested time",
            conflictingAppointments: conflicts,
          },
          { status: 409 },
        )
      }
    }

    // Create the appointment
    const { data: appointment, error } = await supabase
      .from("appointments")
      .insert([
        {
          client_id,
          treatment_id,
          location_id,
          room_id,
          staff_id,
          appointment_date,
          appointment_time,
          duration: duration || 60,
          status: "scheduled",
          notes: notes || "",
          total_price: total_price || 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select(`
        *,
        client_profiles (first_name, last_name, email),
        treatments (name, duration, price),
        locations (name),
        rooms (name),
        users (first_name, last_name)
      `)
      .single()

    if (error) {
      console.error("Error creating appointment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create appointment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      appointment,
      message: "Appointment created successfully",
    })
  } catch (error) {
    console.error("Unexpected error creating appointment:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: "Unable to create appointment at this time",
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
      return NextResponse.json(
        {
          success: false,
          error: "Appointment ID is required",
        },
        { status: 400 },
      )
    }

    const supabase = createClient()

    const { data: appointment, error } = await supabase
      .from("appointments")
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select(`
        *,
        client_profiles (first_name, last_name, email),
        treatments (name, duration, price),
        locations (name),
        rooms (name),
        users (first_name, last_name)
      `)
      .single()

    if (error) {
      console.error("Error updating appointment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update appointment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      appointment,
      message: "Appointment updated successfully",
    })
  } catch (error) {
    console.error("Unexpected error updating appointment:", error)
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
          error: "Appointment ID is required",
        },
        { status: 400 },
      )
    }

    const supabase = createClient()

    // Soft delete by updating status instead of hard delete
    const { data: appointment, error } = await supabase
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
          success: false,
          error: "Failed to cancel appointment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      appointment,
      message: "Appointment cancelled successfully",
    })
  } catch (error) {
    console.error("Unexpected error cancelling appointment:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
