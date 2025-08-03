import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const room_id = searchParams.get("room_id")
    const location_id = searchParams.get("location_id")
    const date = searchParams.get("date")
    const start_time = searchParams.get("start_time")
    const end_time = searchParams.get("end_time")
    const treatment_id = searchParams.get("treatment_id")

    if (!date) {
      return NextResponse.json(
        {
          success: false,
          error: "date parameter is required",
        },
        { status: 400 },
      )
    }

    // Base query for room bookings on the specified date
    let query = supabase
      .from("room_bookings")
      .select(`
        id,
        room_id,
        start_time,
        end_time,
        status,
        booking_type,
        title,
        room:rooms(
          id,
          name,
          capacity,
          location_id,
          room_type:room_types(
            id,
            name,
            color
          ),
          location:locations(
            id,
            name,
            slug
          )
        ),
        appointment:appointments(
          id,
          client:client_profiles(
            id,
            full_name
          ),
          treatment:treatments(
            id,
            name,
            duration
          )
        )
      `)
      .gte("start_time", `${date} 00:00:00`)
      .lte("start_time", `${date} 23:59:59`)
      .eq("status", "confirmed")
      .order("start_time")

    if (room_id) {
      query = query.eq("room_id", room_id)
    }

    if (location_id) {
      // Filter by location through room relationship
      query = query.eq("room.location_id", location_id)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching room bookings:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch room availability",
          details: error.message,
        },
        { status: 500 },
      )
    }

    // If checking specific time slot availability
    if (start_time && end_time && room_id) {
      const requestStart = new Date(`${date} ${start_time}`).getTime()
      const requestEnd = new Date(`${date} ${end_time}`).getTime()

      const conflicts = (bookings || []).filter((booking) => {
        const bookingStart = new Date(booking.start_time).getTime()
        const bookingEnd = new Date(booking.end_time).getTime()

        return (
          (requestStart >= bookingStart && requestStart < bookingEnd) ||
          (requestEnd > bookingStart && requestEnd <= bookingEnd) ||
          (requestStart <= bookingStart && requestEnd >= bookingEnd)
        )
      })

      return NextResponse.json({
        success: true,
        is_available: conflicts.length === 0,
        conflicts,
        requested_slot: {
          room_id: Number.parseInt(room_id),
          date,
          start_time,
          end_time,
        },
      })
    }

    // Get all rooms for the location/treatment if not checking specific room
    let roomsQuery = supabase
      .from("rooms")
      .select(`
        id,
        name,
        capacity,
        location_id,
        is_active,
        room_type:room_types(
          id,
          name,
          color,
          icon
        ),
        location:locations(
          id,
          name,
          slug
        ),
        room_equipment(
          equipment_id,
          quantity,
          equipment:equipment(
            id,
            name,
            category
          )
        )
      `)
      .eq("is_active", true)
      .order("name")

    if (location_id) {
      roomsQuery = roomsQuery.eq("location_id", location_id)
    }

    // Filter rooms by treatment equipment requirements if treatment_id provided
    if (treatment_id) {
      const { data: requirements } = await supabase
        .from("treatment_equipment_requirements")
        .select("equipment_id")
        .eq("treatment_id", treatment_id)
        .eq("is_required", true)

      if (requirements && requirements.length > 0) {
        const requiredEquipmentIds = requirements.map((r) => r.equipment_id)
        // This would need more complex filtering in a real implementation
        // For now, we'll include all rooms and filter client-side
      }
    }

    const { data: rooms, error: roomsError } = await roomsQuery

    if (roomsError) {
      console.error("Error fetching rooms:", roomsError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch rooms",
          details: roomsError.message,
        },
        { status: 500 },
      )
    }

    // Process room availability
    const roomAvailability = (rooms || []).map((room) => {
      const roomBookings = (bookings || []).filter((booking) => booking.room_id === room.id)

      // Generate time slots (assuming 30-minute intervals from 9 AM to 6 PM)
      const timeSlots = []
      for (let hour = 9; hour < 18; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
          const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
          const slotStart = new Date(`${date} ${timeString}`).getTime()
          const slotEnd = slotStart + 30 * 60 * 1000 // 30 minutes

          const isBooked = roomBookings.some((booking) => {
            const bookingStart = new Date(booking.start_time).getTime()
            const bookingEnd = new Date(booking.end_time).getTime()
            return slotStart < bookingEnd && slotEnd > bookingStart
          })

          timeSlots.push({
            time: timeString,
            is_available: !isBooked,
            booking: isBooked
              ? roomBookings.find((b) => {
                  const bookingStart = new Date(b.start_time).getTime()
                  const bookingEnd = new Date(b.end_time).getTime()
                  return slotStart < bookingEnd && slotEnd > bookingStart
                })
              : null,
          })
        }
      }

      return {
        room_id: room.id,
        room_name: room.name,
        room_type: room.room_type,
        location: room.location,
        capacity: room.capacity,
        total_bookings: roomBookings.length,
        time_slots: timeSlots,
        available_slots: timeSlots.filter((slot) => slot.is_available).length,
        equipment:
          room.room_equipment?.map((eq) => ({
            equipment_id: eq.equipment_id,
            name: eq.equipment?.name,
            category: eq.equipment?.category,
            quantity: eq.quantity,
          })) || [],
      }
    })

    return NextResponse.json({
      success: true,
      date,
      room_availability: roomAvailability,
      total_rooms: roomAvailability.length,
      total_bookings: (bookings || []).length,
      filters_applied: {
        room_id: room_id ? Number.parseInt(room_id) : null,
        location_id: location_id ? Number.parseInt(location_id) : null,
        treatment_id: treatment_id ? Number.parseInt(treatment_id) : null,
      },
    })
  } catch (error) {
    console.error("Room availability API error:", error)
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
    const { room_id, date, start_time, end_time, duration_minutes } = body

    if (!room_id || !date || !start_time) {
      return NextResponse.json(
        {
          success: false,
          error: "room_id, date, and start_time are required",
        },
        { status: 400 },
      )
    }

    // Calculate end_time if not provided
    let calculatedEndTime = end_time
    if (!calculatedEndTime && duration_minutes) {
      const startDateTime = new Date(`${date} ${start_time}`)
      const endDateTime = new Date(startDateTime.getTime() + duration_minutes * 60 * 1000)
      calculatedEndTime = endDateTime.toTimeString().slice(0, 5) // HH:MM format
    }

    // Check availability first
    const availabilityResponse = await fetch(
      `${request.url}?room_id=${room_id}&date=${date}&start_time=${start_time}&end_time=${calculatedEndTime}`,
    )
    const availabilityData = await availabilityResponse.json()

    if (!availabilityData.is_available) {
      return NextResponse.json(
        {
          success: false,
          error: "Time slot is not available",
          conflicts: availabilityData.conflicts,
        },
        { status: 409 },
      )
    }

    return NextResponse.json({
      success: true,
      is_available: true,
      message: "Time slot is available for booking",
      slot_details: {
        room_id,
        date,
        start_time,
        end_time: calculatedEndTime,
      },
    })
  } catch (error) {
    console.error("Check availability error:", error)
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
