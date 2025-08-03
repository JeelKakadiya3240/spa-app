import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      location_id,
      treatment_id,
      room_id,
      client_id,
      appointment_date,
      start_time,
      end_time,
      notes,
      total_price,
      payment_method = "pending",
    } = body

    if (!location_id || !treatment_id || !room_id || !client_id || !appointment_date || !start_time) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          required: ["location_id", "treatment_id", "room_id", "client_id", "appointment_date", "start_time"],
        },
        { status: 400 },
      )
    }

    // Check if room is available at the requested time
    const appointmentDateTime = `${appointment_date} ${start_time}`
    const endDateTime = end_time ? `${appointment_date} ${end_time}` : null

    const { data: conflictingBookings, error: conflictError } = await supabase
      .from("room_bookings")
      .select("id, start_time, end_time")
      .eq("room_id", room_id)
      .eq("status", "confirmed")
      .gte("start_time", `${appointment_date} 00:00:00`)
      .lte("start_time", `${appointment_date} 23:59:59`)

    if (conflictError) {
      console.error("Error checking room availability:", conflictError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to check room availability",
        },
        { status: 500 },
      )
    }

    // Check for time conflicts
    if (conflictingBookings && conflictingBookings.length > 0 && endDateTime) {
      const hasConflict = conflictingBookings.some((booking) => {
        const bookingStart = new Date(booking.start_time).getTime()
        const bookingEnd = new Date(booking.end_time).getTime()
        const requestStart = new Date(appointmentDateTime).getTime()
        const requestEnd = new Date(endDateTime).getTime()

        return (
          (requestStart >= bookingStart && requestStart < bookingEnd) ||
          (requestEnd > bookingStart && requestEnd <= bookingEnd) ||
          (requestStart <= bookingStart && requestEnd >= bookingEnd)
        )
      })

      if (hasConflict) {
        return NextResponse.json(
          {
            success: false,
            error: "Room is not available at the requested time",
          },
          { status: 409 },
        )
      }
    }

    // Create the appointment
    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .insert({
        client_id,
        treatment_id,
        location_id,
        appointment_date,
        start_time: appointmentDateTime,
        end_time: endDateTime,
        status: "confirmed",
        payment_status: payment_method === "cash" ? "paid" : "pending",
        total_amount: total_price || 0,
        notes,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (appointmentError) {
      console.error("Error creating appointment:", appointmentError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create appointment",
          details: appointmentError.message,
        },
        { status: 500 },
      )
    }

    // Create room booking
    const { data: roomBooking, error: bookingError } = await supabase
      .from("room_bookings")
      .insert({
        room_id,
        appointment_id: appointment.id,
        client_id,
        booking_type: "treatment",
        title: `Treatment: ${treatment_id}`,
        start_time: appointmentDateTime,
        end_time: endDateTime,
        status: "confirmed",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (bookingError) {
      console.error("Error creating room booking:", bookingError)
      // Don't fail the entire operation, but log the error
    }

    // Update client visit count
    const { error: clientUpdateError } = await supabase
      .from("client_profiles")
      .update({
        total_visits: supabase.raw("total_visits + 1"),
        last_visit: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", client_id)

    if (clientUpdateError) {
      console.error("Error updating client visit count:", clientUpdateError)
      // Don't fail the entire operation
    }

    return NextResponse.json(
      {
        success: true,
        appointment,
        room_booking: roomBooking,
        booking_id: appointment.id,
        status: "confirmed",
        message: "Appointment booked successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Integrated appointment booking error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const client_id = searchParams.get("client_id")
    const location_id = searchParams.get("location_id")
    const date = searchParams.get("date")
    const status = searchParams.get("status")

    let query = supabase
      .from("appointments")
      .select(`
        id,
        appointment_date,
        start_time,
        end_time,
        status,
        payment_status,
        total_amount,
        notes,
        created_at,
        updated_at,
        client:client_profiles(
          id,
          full_name,
          email,
          phone,
          membership_number
        ),
        treatment:treatments(
          id,
          name,
          description,
          base_price,
          duration
        ),
        location:locations(
          id,
          name,
          address,
          city,
          state
        ),
        room_bookings(
          id,
          room:rooms(
            id,
            name,
            room_type:room_types(
              name,
              color
            )
          )
        )
      `)
      .order("appointment_date", { ascending: false })
      .order("start_time", { ascending: false })

    if (client_id) {
      query = query.eq("client_id", client_id)
    }

    if (location_id) {
      query = query.eq("location_id", location_id)
    }

    if (date) {
      query = query.eq("appointment_date", date)
    }

    if (status) {
      query = query.eq("status", status)
    }

    const { data: appointments, error } = await query

    if (error) {
      console.error("Error fetching appointments:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch appointments",
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      appointments: appointments || [],
      count: appointments?.length || 0,
    })
  } catch (error) {
    console.error("Fetch appointments error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, status, payment_status, notes, start_time, end_time } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Appointment ID is required",
        },
        { status: 400 },
      )
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (status !== undefined) updateData.status = status
    if (payment_status !== undefined) updateData.payment_status = payment_status
    if (notes !== undefined) updateData.notes = notes
    if (start_time !== undefined) updateData.start_time = start_time
    if (end_time !== undefined) updateData.end_time = end_time

    const { data: appointment, error } = await supabase
      .from("appointments")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating appointment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update appointment",
        },
        { status: 500 },
      )
    }

    // Update related room booking if status changed
    if (status !== undefined) {
      await supabase
        .from("room_bookings")
        .update({
          status: status === "cancelled" ? "cancelled" : "confirmed",
          updated_at: new Date().toISOString(),
        })
        .eq("appointment_id", id)
    }

    return NextResponse.json({
      success: true,
      appointment,
      message: "Appointment updated successfully",
    })
  } catch (error) {
    console.error("Update appointment error:", error)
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

    // Soft delete by setting status to cancelled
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
        },
        { status: 500 },
      )
    }

    // Cancel related room booking
    await supabase
      .from("room_bookings")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("appointment_id", id)

    return NextResponse.json({
      success: true,
      appointment,
      message: "Appointment cancelled successfully",
    })
  } catch (error) {
    console.error("Cancel appointment error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
