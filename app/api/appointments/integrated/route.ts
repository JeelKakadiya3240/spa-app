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
      appointment_time,
      notes,
      payment_method,
      total_amount,
    } = body

    // Validate required fields
    if (
      !location_id ||
      !treatment_id ||
      !room_id ||
      !client_id ||
      !appointment_date ||
      !appointment_time ||
      !payment_method
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Start transaction
    const { data: existingBooking, error: checkError } = await supabase
      .from("room_bookings")
      .select("id")
      .eq("room_id", room_id)
      .eq("booking_date", appointment_date)
      .eq("start_time", appointment_time)
      .eq("status", "confirmed")
      .single()

    if (existingBooking) {
      return NextResponse.json({ error: "Time slot is no longer available" }, { status: 409 })
    }

    // Create the appointment
    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .insert({
        client_id,
        treatment_id,
        location_id,
        appointment_date,
        appointment_time,
        status: "scheduled",
        notes,
        payment_method,
        total_amount,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (appointmentError) {
      console.error("Appointment creation error:", appointmentError)
      return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 })
    }

    // Create room booking
    const { data: roomBooking, error: roomBookingError } = await supabase
      .from("room_bookings")
      .insert({
        room_id,
        appointment_id: appointment.id,
        booking_date: appointment_date,
        start_time: appointment_time,
        end_time: appointment_time, // Will be calculated based on treatment duration
        status: "confirmed",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (roomBookingError) {
      console.error("Room booking error:", roomBookingError)
      // Rollback appointment
      await supabase.from("appointments").delete().eq("id", appointment.id)

      return NextResponse.json({ error: "Failed to create room booking" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      booking_id: appointment.id,
      room_booking_id: roomBooking.id,
      status: "confirmed",
      appointment,
      roomBooking,
    })
  } catch (error) {
    console.error("Integrated booking error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
