import { createClient } from "@supabase/supabase-js"
import { type NextRequest, NextResponse } from "next/server"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { location_id, treatment_id, room_id, start_time, end_time, client_info } = body

    // Validate required fields
    if (!location_id || !treatment_id || !room_id || !start_time || !end_time || !client_info) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!client_info.first_name || !client_info.last_name || !client_info.email) {
      return NextResponse.json({ error: "Client information incomplete" }, { status: 400 })
    }

    // Check if location exists
    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("id, name")
      .eq("id", location_id)
      .single()

    if (locationError || !location) {
      return NextResponse.json({ error: "Invalid location" }, { status: 400 })
    }

    // Check if treatment exists
    const { data: treatment, error: treatmentError } = await supabase
      .from("treatments")
      .select("id, name, base_price, duration_minutes")
      .eq("id", treatment_id)
      .single()

    if (treatmentError || !treatment) {
      return NextResponse.json({ error: "Invalid treatment" }, { status: 400 })
    }

    // Check if room exists and belongs to location
    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .select("id, name, location_id")
      .eq("id", room_id)
      .eq("location_id", location_id)
      .single()

    if (roomError || !room) {
      return NextResponse.json({ error: "Invalid room for this location" }, { status: 400 })
    }

    // Check for conflicts
    const { data: conflicts, error: conflictError } = await supabase
      .from("room_bookings")
      .select("id")
      .eq("room_id", room_id)
      .eq("status", "confirmed")
      .or(
        `and(start_time.lte.${start_time},end_time.gt.${start_time}),and(start_time.lt.${end_time},end_time.gte.${end_time}),and(start_time.gte.${start_time},end_time.lte.${end_time})`,
      )

    if (conflictError) {
      console.error("Error checking conflicts:", conflictError)
      return NextResponse.json({ error: "Failed to check availability" }, { status: 500 })
    }

    if (conflicts && conflicts.length > 0) {
      return NextResponse.json({ error: "Time slot is no longer available" }, { status: 409 })
    }

    // Create or find client
    let clientId: string

    // First try to find existing client by email
    const { data: existingClient, error: clientFindError } = await supabase
      .from("client_profiles")
      .select("id")
      .eq("email", client_info.email)
      .single()

    if (existingClient) {
      clientId = existingClient.id

      // Update client info if provided
      const { error: updateError } = await supabase
        .from("client_profiles")
        .update({
          first_name: client_info.first_name,
          last_name: client_info.last_name,
          phone: client_info.phone || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", clientId)

      if (updateError) {
        console.error("Error updating client:", updateError)
      }
    } else {
      // Create new client
      const { data: newClient, error: clientCreateError } = await supabase
        .from("client_profiles")
        .insert([
          {
            first_name: client_info.first_name,
            last_name: client_info.last_name,
            email: client_info.email,
            phone: client_info.phone || null,
            membership_number: null,
            is_active: true,
          },
        ])
        .select("id")
        .single()

      if (clientCreateError || !newClient) {
        console.error("Error creating client:", clientCreateError)
        return NextResponse.json({ error: "Failed to create client profile" }, { status: 500 })
      }

      clientId = newClient.id
    }

    // Create the room booking
    const { data: booking, error: bookingError } = await supabase
      .from("room_bookings")
      .insert([
        {
          room_id,
          client_id: clientId,
          start_time,
          end_time,
          status: "confirmed",
          booking_type: "treatment",
          notes: client_info.notes || null,
        },
      ])
      .select(`
        id,
        start_time,
        end_time,
        status,
        notes,
        room:rooms(id, name),
        client:client_profiles(id, first_name, last_name, email)
      `)
      .single()

    if (bookingError || !booking) {
      console.error("Error creating booking:", bookingError)
      return NextResponse.json({ error: "Failed to create booking" }, { status: 500 })
    }

    // Create the appointment record
    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .insert([
        {
          client_id: clientId,
          treatment_id,
          location_id,
          room_booking_id: booking.id,
          scheduled_start: start_time,
          scheduled_end: end_time,
          status: "scheduled",
          total_price: treatment.base_price,
          notes: client_info.notes || null,
        },
      ])
      .select(`
        id,
        scheduled_start,
        scheduled_end,
        status,
        total_price,
        notes,
        treatment:treatments(id, name, duration_minutes),
        location:locations(id, name, city, state),
        client:client_profiles(id, first_name, last_name, email, phone),
        room_booking:room_bookings(
          id,
          room:rooms(id, name)
        )
      `)
      .single()

    if (appointmentError || !appointment) {
      console.error("Error creating appointment:", appointmentError)

      // Clean up the booking if appointment creation failed
      await supabase.from("room_bookings").delete().eq("id", booking.id)

      return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 })
    }

    return NextResponse.json(
      {
        appointment,
        message: "Booking created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Integrated booking error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
