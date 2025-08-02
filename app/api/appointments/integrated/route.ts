import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { location_id, treatment_id, client_id, room_id, booking_date, start_time, notes, consent_given } = body

    // Validate required fields
    if (!location_id || !treatment_id || !client_id || !booking_date || !start_time) {
      return NextResponse.json(
        { error: "Missing required fields: location_id, treatment_id, client_id, booking_date, start_time" },
        { status: 400 },
      )
    }

    // Get treatment details to calculate end time
    const { data: treatment, error: treatmentError } = await supabase
      .from("treatments")
      .select("duration, consent_required")
      .eq("id", treatment_id)
      .single()

    if (treatmentError || !treatment) {
      return NextResponse.json({ error: "Treatment not found" }, { status: 404 })
    }

    // Calculate end time
    const startDateTime = new Date(`${booking_date}T${start_time}`)
    const endDateTime = new Date(startDateTime.getTime() + treatment.duration * 60000)
    const end_time = endDateTime.toTimeString().slice(0, 8)

    // Check for conflicts if room_id is provided
    if (room_id) {
      const { data: conflicts, error: conflictError } = await supabase
        .from("room_bookings")
        .select("id")
        .eq("room_id", room_id)
        .eq("booking_date", booking_date)
        .eq("status", "confirmed")
        .or(
          `and(start_time.lte.${start_time},end_time.gt.${start_time}),and(start_time.lt.${end_time},end_time.gte.${end_time}),and(start_time.gte.${start_time},end_time.lte.${end_time})`,
        )

      if (conflictError) {
        console.error("Error checking conflicts:", conflictError)
        return NextResponse.json({ error: "Failed to check room availability" }, { status: 500 })
      }

      if (conflicts && conflicts.length > 0) {
        return NextResponse.json({ error: "Room is not available at the selected time" }, { status: 409 })
      }
    }

    // If no room specified, find an available room
    let finalRoomId = room_id
    if (!finalRoomId) {
      // Get rooms suitable for this treatment at this location
      const { data: availableRooms, error: roomError } = await supabase
        .from("rooms")
        .select(`
          id,
          name,
          room_equipment!inner(equipment_id),
          treatment_equipment_requirements!inner(
            equipment_id,
            treatments!inner(id)
          )
        `)
        .eq("location_id", location_id)
        .eq("treatment_equipment_requirements.treatments.id", treatment_id)

      if (roomError) {
        console.error("Error finding available rooms:", roomError)
        return NextResponse.json({ error: "Failed to find available rooms" }, { status: 500 })
      }

      if (!availableRooms || availableRooms.length === 0) {
        return NextResponse.json({ error: "No suitable rooms available for this treatment" }, { status: 404 })
      }

      // Check each room for availability
      for (const room of availableRooms) {
        const { data: roomConflicts } = await supabase
          .from("room_bookings")
          .select("id")
          .eq("room_id", room.id)
          .eq("booking_date", booking_date)
          .eq("status", "confirmed")
          .or(
            `and(start_time.lte.${start_time},end_time.gt.${start_time}),and(start_time.lt.${end_time},end_time.gte.${end_time}),and(start_time.gte.${start_time},end_time.lte.${end_time})`,
          )

        if (!roomConflicts || roomConflicts.length === 0) {
          finalRoomId = room.id
          break
        }
      }

      if (!finalRoomId) {
        return NextResponse.json({ error: "No rooms available at the selected time" }, { status: 409 })
      }
    }

    // Create the booking
    const { data: booking, error: bookingError } = await supabase
      .from("room_bookings")
      .insert([
        {
          location_id,
          treatment_id,
          client_id,
          room_id: finalRoomId,
          booking_date,
          start_time,
          end_time,
          status: "confirmed",
          notes,
          consent_given: treatment.consent_required ? consent_given : null,
          created_by: "system", // In a real app, this would be the authenticated user
        },
      ])
      .select(`
        id,
        booking_date,
        start_time,
        end_time,
        status,
        locations(name),
        treatments(name, duration, base_price),
        clients(first_name, last_name, email),
        rooms(name)
      `)
      .single()

    if (bookingError) {
      console.error("Error creating booking:", bookingError)
      return NextResponse.json({ error: "Failed to create booking" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      booking_id: booking.id,
      booking: booking,
      message: "Booking created successfully",
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const location_id = searchParams.get("location_id")
    const client_id = searchParams.get("client_id")
    const date = searchParams.get("date")

    let query = supabase
      .from("room_bookings")
      .select(`
        id,
        booking_date,
        start_time,
        end_time,
        status,
        notes,
        locations(name, city, state),
        treatments(name, duration, base_price),
        clients(first_name, last_name, email),
        rooms(name, description)
      `)
      .order("booking_date", { ascending: true })
      .order("start_time", { ascending: true })

    if (location_id) {
      query = query.eq("location_id", location_id)
    }

    if (client_id) {
      query = query.eq("client_id", client_id)
    }

    if (date) {
      query = query.eq("booking_date", date)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching bookings:", error)
      return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 })
    }

    return NextResponse.json(bookings)
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
