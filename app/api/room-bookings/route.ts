import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roomId = searchParams.get("room_id")
    const startDate = searchParams.get("start_date") || new Date().toISOString().split("T")[0]
    const endDate =
      searchParams.get("end_date") || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

    let query = supabase
      .from("room_bookings")
      .select(`
        *,
        rooms:room_id (
          id,
          name,
          room_type,
          capacity
        ),
        client_profiles:client_id (
          id,
          first_name,
          last_name,
          full_name,
          email
        )
      `)
      .gte("start_time", `${startDate}T00:00:00Z`)
      .lt("start_time", `${endDate}T23:59:59Z`)
      .order("start_time", { ascending: true })

    if (roomId) {
      query = query.eq("room_id", roomId)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching room bookings:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ bookings })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      room_id,
      client_id,
      staff_id,
      title,
      description,
      start_time,
      end_time,
      booking_type = "appointment",
      status = "scheduled",
      notes,
    } = body

    // Validate required fields
    if (!title || !start_time || !end_time) {
      return NextResponse.json({ error: "Missing required fields: title, start_time, end_time" }, { status: 400 })
    }

    // Validate time range
    if (new Date(start_time) >= new Date(end_time)) {
      return NextResponse.json({ error: "Start time must be before end time" }, { status: 400 })
    }

    // Check room availability if room_id is provided
    if (room_id) {
      const { data: availabilityCheck, error: availabilityError } = await supabase.rpc("check_room_availability", {
        p_room_id: room_id,
        p_start_time: start_time,
        p_end_time: end_time,
      })

      if (availabilityError) {
        console.error("Error checking room availability:", availabilityError)
        return NextResponse.json({ error: "Failed to check room availability" }, { status: 500 })
      }

      if (!availabilityCheck) {
        return NextResponse.json({ error: "Room is not available for the selected time slot" }, { status: 409 })
      }
    }

    // Create the booking
    const { data: booking, error } = await supabase
      .from("room_bookings")
      .insert({
        room_id,
        client_id,
        staff_id,
        title,
        description,
        start_time,
        end_time,
        booking_type,
        status,
        notes,
      })
      .select(`
        *,
        rooms:room_id (
          id,
          name,
          room_type,
          capacity
        ),
        client_profiles:client_id (
          id,
          first_name,
          last_name,
          full_name,
          email
        )
      `)
      .single()

    if (error) {
      console.error("Error creating room booking:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ booking }, { status: 201 })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
