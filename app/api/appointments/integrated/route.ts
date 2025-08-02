import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const body = await request.json()

    const {
      locationId,
      treatmentId,
      roomId,
      appointmentDate,
      startTime,
      endTime,
      clientInfo,
      selectedAddons = [],
      paymentMethod,
      notes,
    } = body

    // Validate required fields
    if (!locationId || !treatmentId || !roomId || !appointmentDate || !startTime || !endTime || !clientInfo) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Start a transaction
    const { data: transaction, error: transactionError } = await supabase.rpc("begin_transaction")

    try {
      // 1. Create or get client profile
      let clientId = null

      // Check if client exists
      const { data: existingClient } = await supabase
        .from("client_profiles")
        .select("id")
        .eq("email", clientInfo.email)
        .single()

      if (existingClient) {
        clientId = existingClient.id

        // Update client info
        await supabase
          .from("client_profiles")
          .update({
            first_name: clientInfo.firstName,
            last_name: clientInfo.lastName,
            phone: clientInfo.phone,
            updated_at: new Date().toISOString(),
          })
          .eq("id", clientId)
      } else {
        // Create new client
        const { data: newClient, error: clientError } = await supabase
          .from("client_profiles")
          .insert({
            first_name: clientInfo.firstName,
            last_name: clientInfo.lastName,
            email: clientInfo.email,
            phone: clientInfo.phone,
            date_of_birth: clientInfo.dateOfBirth || null,
            emergency_contact_name: clientInfo.emergencyContactName || null,
            emergency_contact_phone: clientInfo.emergencyContactPhone || null,
          })
          .select("id")
          .single()

        if (clientError) throw clientError
        clientId = newClient.id
      }

      // 2. Get treatment details for pricing
      const { data: treatment, error: treatmentError } = await supabase
        .from("treatments")
        .select("name, base_price, duration_minutes")
        .eq("id", treatmentId)
        .single()

      if (treatmentError) throw treatmentError

      // 3. Calculate total amount
      let totalAmount = treatment.base_price

      if (selectedAddons.length > 0) {
        const { data: addons, error: addonsError } = await supabase
          .from("addons")
          .select("price")
          .in("id", selectedAddons)

        if (addonsError) throw addonsError
        totalAmount += addons.reduce((sum, addon) => sum + addon.price, 0)
      }

      // 4. Check room availability
      const appointmentDateTime = new Date(`${appointmentDate}T${startTime}`)
      const endDateTime = new Date(`${appointmentDate}T${endTime}`)

      const { data: conflictingBookings, error: conflictError } = await supabase
        .from("room_bookings")
        .select("id")
        .eq("room_id", roomId)
        .eq("status", "confirmed")
        .or(
          `and(start_time.lte.${appointmentDateTime.toISOString()},end_time.gt.${appointmentDateTime.toISOString()}),and(start_time.lt.${endDateTime.toISOString()},end_time.gte.${endDateTime.toISOString()})`,
        )

      if (conflictError) throw conflictError

      if (conflictingBookings && conflictingBookings.length > 0) {
        return NextResponse.json({ error: "Room is not available at the selected time" }, { status: 409 })
      }

      // 5. Create the appointment
      const { data: appointment, error: appointmentError } = await supabase
        .from("appointments")
        .insert({
          client_id: clientId,
          treatment_id: treatmentId,
          location_id: locationId,
          appointment_date: appointmentDate,
          start_time: startTime,
          end_time: endTime,
          status: "confirmed",
          total_amount: totalAmount,
          payment_method: paymentMethod,
          notes: notes,
          created_by: "system", // In a real app, this would be the logged-in user
        })
        .select("id")
        .single()

      if (appointmentError) throw appointmentError

      // 6. Create the room booking
      const { data: roomBooking, error: roomBookingError } = await supabase
        .from("room_bookings")
        .insert({
          room_id: roomId,
          appointment_id: appointment.id,
          title: `${treatment.name} - ${clientInfo.firstName} ${clientInfo.lastName}`,
          description: notes || `Treatment appointment for ${clientInfo.firstName} ${clientInfo.lastName}`,
          start_time: appointmentDateTime.toISOString(),
          end_time: endDateTime.toISOString(),
          booking_type: "appointment",
          status: "confirmed",
          created_by: "system",
        })
        .select("id")
        .single()

      if (roomBookingError) throw roomBookingError

      // 7. Create addon appointments if any
      if (selectedAddons.length > 0) {
        const addonInserts = selectedAddons.map((addonId) => ({
          appointment_id: appointment.id,
          addon_id: addonId,
        }))

        const { error: addonError } = await supabase.from("appointment_addons").insert(addonInserts)

        if (addonError) throw addonError
      }

      // 8. Reserve required equipment
      const { data: equipmentRequirements, error: equipmentError } = await supabase
        .from("treatment_equipment_requirements")
        .select(`
          equipment_id,
          quantity_required,
          equipment (name)
        `)
        .eq("treatment_id", treatmentId)
        .eq("is_required", true)

      if (equipmentError) throw equipmentError

      if (equipmentRequirements && equipmentRequirements.length > 0) {
        const equipmentBookings = equipmentRequirements.map((req) => ({
          room_booking_id: roomBooking.id,
          equipment_id: req.equipment_id,
          quantity_reserved: req.quantity_required,
          start_time: appointmentDateTime.toISOString(),
          end_time: endDateTime.toISOString(),
          status: "confirmed",
        }))

        const { error: equipmentBookingError } = await supabase.from("equipment_bookings").insert(equipmentBookings)

        if (equipmentBookingError) throw equipmentBookingError
      }

      // Commit transaction
      await supabase.rpc("commit_transaction")

      return NextResponse.json({
        success: true,
        appointmentId: appointment.id,
        roomBookingId: roomBooking.id,
        message: "Appointment booked successfully",
      })
    } catch (error) {
      // Rollback transaction
      await supabase.rpc("rollback_transaction")
      throw error
    }
  } catch (error) {
    console.error("Error creating integrated appointment:", error)
    return NextResponse.json(
      {
        error: "Failed to create appointment",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
