import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

const supabase = createServiceRoleClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      location_id,
      treatment_id,
      appointment_date,
      appointment_time,
      room_id,
      client_info,
      duration,
      total_price,
      notes,
    } = body

    // Validate required fields
    if (!location_id || !treatment_id || !appointment_date || !appointment_time || !client_info) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    // Create or find client
    let client
    const { data: existingClient } = await supabase
      .from("client_profiles")
      .select("*")
      .eq("email", client_info.email)
      .single()

    if (existingClient) {
      client = existingClient
    } else {
      // Create new client profile
      const year = new Date().getFullYear()
      const randomNum = Math.floor(Math.random() * 1000000)
        .toString()
        .padStart(6, "0")
      const membershipNumber = `SPA-${year}-${randomNum}`
      const qrCode = `QR-${membershipNumber}`

      const { data: newClient, error: clientError } = await supabase
        .from("client_profiles")
        .insert({
          first_name: client_info.first_name,
          last_name: client_info.last_name,
          full_name: `${client_info.first_name} ${client_info.last_name}`,
          email: client_info.email,
          phone: client_info.phone,
          membership_number: membershipNumber,
          qr_code: qrCode,
          preferred_location_id: location_id,
          is_active: true,
          total_visits: 0,
        })
        .select()
        .single()

      if (clientError) {
        return NextResponse.json(
          { success: false, error: `Failed to create client: ${clientError.message}` },
          { status: 500 },
        )
      }

      client = newClient
    }

    // Create appointment datetime
    const appointmentDateTime = new Date(`${appointment_date}T${appointment_time}:00`)
    const endDateTime = new Date(appointmentDateTime.getTime() + (duration || 60) * 60000)

    // Find suitable room if not provided
    let finalRoomId = room_id
    if (!finalRoomId) {
      // Find available room for this treatment
      const { data: availableRooms } = await supabase
        .from("rooms")
        .select(`
          id,
          name,
          room_type:room_types(id, name)
        `)
        .eq("location_id", location_id)
        .eq("is_active", true)

      if (availableRooms && availableRooms.length > 0) {
        finalRoomId = availableRooms[0].id
      }
    }

    // Create the appointment
    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .insert({
        client_id: client.id,
        treatment_id: treatment_id,
        location_id: location_id,
        appointment_date: appointment_date,
        appointment_time: appointment_time,
        duration_minutes: duration || 60,
        total_price: total_price || 0,
        status: "confirmed",
        notes: notes || client_info.notes || null,
      })
      .select()
      .single()

    if (appointmentError) {
      return NextResponse.json(
        { success: false, error: `Failed to create appointment: ${appointmentError.message}` },
        { status: 500 },
      )
    }

    // Create room booking if room is available
    if (finalRoomId) {
      const { error: roomBookingError } = await supabase.from("room_bookings").insert({
        room_id: finalRoomId,
        client_id: client.id,
        treatment_id: treatment_id,
        start_time: appointmentDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        status: "confirmed",
        notes: `Appointment booking for ${client.first_name} ${client.last_name}`,
      })

      if (roomBookingError) {
        console.warn("Failed to create room booking:", roomBookingError.message)
        // Don't fail the entire request if room booking fails
      }
    }

    // Update client visit count
    await supabase
      .from("client_profiles")
      .update({
        total_visits: (client.total_visits || 0) + 1,
        last_visit: new Date().toISOString(),
      })
      .eq("id", client.id)

    return NextResponse.json({
      success: true,
      appointment,
      client,
      message: "Booking created successfully",
    })
  } catch (error) {
    console.error("Booking creation error:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const clientId = searchParams.get("client_id")
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")

    let query = supabase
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
          description,
          duration
        ),
        location:locations(
          id,
          name,
          city,
          state
        )
      `)
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true })

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (clientId) {
      query = query.eq("client_id", clientId)
    }

    if (startDate) {
      query = query.gte("appointment_date", startDate)
    }

    if (endDate) {
      query = query.lte("appointment_date", endDate)
    }

    const { data: appointments, error } = await query

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      appointments: appointments || [],
    })
  } catch (error) {
    console.error("Appointments fetch error:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
