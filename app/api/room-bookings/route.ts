import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roomId = searchParams.get("room_id")
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")
    const status = searchParams.get("status")
    const bookingType = searchParams.get("booking_type")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    let query = supabase
      .from("room_bookings")
      .select(`
        *,
        rooms (
          id,
          name,
          description,
          capacity,
          locations (
            id,
            name,
            city,
            state
          ),
          room_types (
            id,
            name,
            description,
            color,
            icon
          )
        ),
        client_profiles (
          id,
          email,
          first_name,
          last_name,
          full_name,
          phone,
          membership_number
        )
      `)
      .order("start_time", { ascending: true })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (roomId) {
      query = query.eq("room_id", roomId)
    }

    if (startDate) {
      query = query.gte("start_time", startDate)
    }

    if (endDate) {
      query = query.lte("end_time", endDate)
    }

    if (status) {
      query = query.eq("status", status)
    }

    if (bookingType) {
      query = query.eq("booking_type", bookingType)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching room bookings:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      bookings: bookings || [],
      count: bookings?.length || 0,
      filters: {
        room_id: roomId,
        start_date: startDate,
        end_date: endDate,
        status,
        booking_type: bookingType,
      },
    })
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
      appointment_id,
      title,
      description,
      start_time,
      end_time,
      booking_type = "appointment",
      status = "scheduled",
      notes,
    } = body

    // Validate required fields
    if (!room_id || !title || !start_time || !end_time) {
      return NextResponse.json(
        { error: "Missing required fields: room_id, title, start_time, end_time" },
        { status: 400 },
      )
    }

    // Validate time range
    if (new Date(start_time) >= new Date(end_time)) {
      return NextResponse.json({ error: "Start time must be before end time" }, { status: 400 })
    }

    // Validate booking type
    const validBookingTypes = ["appointment", "maintenance", "blocked"]
    if (!validBookingTypes.includes(booking_type)) {
      return NextResponse.json(
        { error: `Invalid booking_type. Must be one of: ${validBookingTypes.join(", ")}` },
        { status: 400 },
      )
    }

    // Validate status
    const validStatuses = ["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
        { status: 400 },
      )
    }

    // Check room availability using the database function
    const { data: isAvailable, error: availabilityError } = await supabase.rpc("check_room_availability", {
      p_room_id: room_id,
      p_start_time: start_time,
      p_end_time: end_time,
    })

    if (availabilityError) {
      console.error("Error checking room availability:", availabilityError)
      // Continue without availability check if function doesn't exist
      console.warn("Room availability check failed, proceeding without validation")
    } else if (!isAvailable) {
      return NextResponse.json({ error: "Room is not available for the specified time slot" }, { status: 409 })
    }

    // Create the booking
    const { data: booking, error: insertError } = await supabase
      .from("room_bookings")
      .insert({
        room_id,
        client_id,
        staff_id,
        appointment_id,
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
        rooms (
          id,
          name,
          description,
          capacity,
          locations (
            id,
            name,
            city,
            state
          ),
          room_types (
            id,
            name,
            description,
            color,
            icon
          )
        ),
        client_profiles (
          id,
          email,
          first_name,
          last_name,
          full_name,
          phone,
          membership_number
        )
      `)
      .single()

    if (insertError) {
      console.error("Error creating room booking:", insertError)
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    return NextResponse.json({ booking }, { status: 201 })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ error: "Booking ID is required" }, { status: 400 })
    }

    // Validate time range if both times are provided
    if (updates.start_time && updates.end_time && new Date(updates.start_time) >= new Date(updates.end_time)) {
      return NextResponse.json({ error: "Start time must be before end time" }, { status: 400 })
    }

    // If updating time slots, check availability
    if (updates.start_time || updates.end_time || updates.room_id) {
      // Get current booking details
      const { data: currentBooking, error: fetchError } = await supabase
        .from("room_bookings")
        .select("room_id, start_time, end_time")
        .eq("id", id)
        .single()

      if (fetchError) {
        return NextResponse.json({ error: "Booking not found" }, { status: 404 })
      }

      const roomId = updates.room_id || currentBooking.room_id
      const startTime = updates.start_time || currentBooking.start_time
      const endTime = updates.end_time || currentBooking.end_time

      // Check availability (excluding current booking)
      const { data: isAvailable, error: availabilityError } = await supabase.rpc("check_room_availability", {
        p_room_id: roomId,
        p_start_time: startTime,
        p_end_time: endTime,
        p_exclude_booking_id: id,
      })

      if (availabilityError) {
        console.error("Error checking room availability:", availabilityError)
        // Continue without availability check if function doesn't exist
        console.warn("Room availability check failed, proceeding without validation")
      } else if (!isAvailable) {
        return NextResponse.json({ error: "Room is not available for the specified time slot" }, { status: 409 })
      }
    }

    // Validate booking type if provided
    if (updates.booking_type) {
      const validBookingTypes = ["appointment", "maintenance", "blocked"]
      if (!validBookingTypes.includes(updates.booking_type)) {
        return NextResponse.json(
          { error: `Invalid booking_type. Must be one of: ${validBookingTypes.join(", ")}` },
          { status: 400 },
        )
      }
    }

    // Validate status if provided
    if (updates.status) {
      const validStatuses = ["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]
      if (!validStatuses.includes(updates.status)) {
        return NextResponse.json(
          { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
          { status: 400 },
        )
      }
    }

    const { data: booking, error: updateError } = await supabase
      .from("room_bookings")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select(`
        *,
        rooms (
          id,
          name,
          description,
          capacity,
          locations (
            id,
            name,
            city,
            state
          ),
          room_types (
            id,
            name,
            description,
            color,
            icon
          )
        ),
        client_profiles (
          id,
          email,
          first_name,
          last_name,
          full_name,
          phone,
          membership_number
        )
      `)
      .single()

    if (updateError) {
      console.error("Error updating room booking:", updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 })
    }

    return NextResponse.json({ booking })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Booking ID is required" }, { status: 400 })
    }

    const { data: booking, error } = await supabase.from("room_bookings").delete().eq("id", id).select().single()

    if (error) {
      console.error("Error deleting room booking:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 })
    }

    return NextResponse.json({ message: "Room booking deleted successfully", booking })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
