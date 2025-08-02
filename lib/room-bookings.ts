"use server"

import { createServiceRoleClient } from "@/lib/supabase"
import type {
  RoomBooking,
  BookingConflict,
  CreateRoomBookingData,
  BookingAvailabilityQuery,
  RoomAvailabilityResult,
  AvailabilitySlot,
} from "@/types/bookings"

const supabase = createServiceRoleClient()

// Room Availability Functions
export async function checkRoomAvailability(
  roomId: string,
  startTime: string,
  endTime: string,
  excludeBookingId?: string,
): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc("check_room_availability", {
      p_room_id: roomId,
      p_start_time: startTime,
      p_end_time: endTime,
      p_exclude_booking_id: excludeBookingId || null,
    })

    if (error) {
      console.error("Error checking room availability:", error)
      throw new Error("Failed to check room availability")
    }

    return data as boolean
  } catch (error) {
    console.error("Error in checkRoomAvailability:", error)
    throw error
  }
}

export async function checkEquipmentAvailability(
  equipmentId: string,
  quantityNeeded: number,
  startTime: string,
  endTime: string,
  excludeBookingId?: string,
): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc("check_equipment_availability", {
      p_equipment_id: equipmentId,
      p_quantity_needed: quantityNeeded,
      p_start_time: startTime,
      p_end_time: endTime,
      p_exclude_booking_id: excludeBookingId || null,
    })

    if (error) {
      console.error("Error checking equipment availability:", error)
      throw new Error("Failed to check equipment availability")
    }

    return data as boolean
  } catch (error) {
    console.error("Error in checkEquipmentAvailability:", error)
    throw error
  }
}

// Get available rooms for a specific time slot and treatment requirements
export async function getAvailableRooms(query: BookingAvailabilityQuery): Promise<RoomAvailabilityResult[]> {
  try {
    console.log("🔄 Getting available rooms for query:", query)

    // Get rooms that match the location and treatment requirements
    let roomsQuery = supabase
      .from("rooms")
      .select(`
        id,
        name,
        capacity,
        room_type:room_types(
          id,
          name,
          color,
          icon
        ),
        location:locations(
          id,
          name
        ),
        room_equipment(
          equipment_id,
          quantity,
          is_built_in,
          equipment:equipment(
            id,
            name,
            is_portable
          )
        )
      `)
      .eq("is_active", true)

    if (query.location_id) {
      roomsQuery = roomsQuery.eq("location_id", query.location_id)
    }

    if (query.preferred_room_type_id) {
      roomsQuery = roomsQuery.eq("room_type_id", query.preferred_room_type_id)
    }

    const { data: rooms, error: roomsError } = await roomsQuery

    if (roomsError) {
      console.error("Error fetching rooms:", roomsError)
      throw new Error("Failed to fetch rooms")
    }

    if (!rooms || rooms.length === 0) {
      return []
    }

    // Generate time slots for the date range
    const slots = generateTimeSlots(query.start_date, query.end_date, query.duration_minutes)

    const results: RoomAvailabilityResult[] = []

    for (const room of rooms) {
      const availableSlots: AvailabilitySlot[] = []
      const equipmentConflicts: any[] = []

      for (const slot of slots) {
        // Check room availability
        const isRoomAvailable = await checkRoomAvailability(room.id, slot.start_time, slot.end_time)

        // Check equipment availability if treatment requires specific equipment
        let equipmentAvailable = true
        const slotConflicts: string[] = []

        if (query.treatment_ids && query.treatment_ids.length > 0) {
          // Get equipment requirements for treatments
          const { data: requirements } = await supabase
            .from("treatment_equipment_requirements")
            .select(`
              equipment_id,
              quantity_required,
              is_required,
              equipment:equipment(name)
            `)
            .in("treatment_id", query.treatment_ids)
            .eq("is_required", true)

          if (requirements) {
            for (const req of requirements) {
              const isEquipmentAvailable = await checkEquipmentAvailability(
                req.equipment_id,
                req.quantity_required,
                slot.start_time,
                slot.end_time,
              )

              if (!isEquipmentAvailable) {
                equipmentAvailable = false
                slotConflicts.push(`${req.equipment.name} not available`)

                // Track equipment conflicts
                const existingConflict = equipmentConflicts.find((c) => c.equipment_id === req.equipment_id)
                if (!existingConflict) {
                  equipmentConflicts.push({
                    equipment_id: req.equipment_id,
                    equipment_name: req.equipment.name,
                    required_quantity: req.quantity_required,
                    available_quantity: 0, // Would need to calculate actual available quantity
                  })
                }
              }
            }
          }
        }

        if (!isRoomAvailable) {
          slotConflicts.push("Room already booked")
        }

        availableSlots.push({
          start_time: slot.start_time,
          end_time: slot.end_time,
          is_available: isRoomAvailable && equipmentAvailable,
          room_id: room.id,
          room_name: room.name,
          room_type: room.room_type?.name,
          conflicts: slotConflicts,
        })
      }

      results.push({
        room: {
          id: room.id,
          name: room.name,
          room_type: room.room_type,
          location: room.location,
        },
        available_slots: availableSlots,
        equipment_conflicts: equipmentConflicts,
      })
    }

    console.log("✅ Found available rooms:", results.length)
    return results
  } catch (error) {
    console.error("Error in getAvailableRooms:", error)
    throw error
  }
}

// Generate time slots for availability checking
function generateTimeSlots(startDate: string, endDate: string, durationMinutes: number): AvailabilitySlot[] {
  const slots: AvailabilitySlot[] = []
  const start = new Date(startDate)
  const end = new Date(endDate)

  // Business hours: 9 AM to 6 PM
  const businessStart = 9
  const businessEnd = 18
  const slotInterval = 30 // 30-minute intervals

  const currentDate = new Date(start)

  while (currentDate <= end) {
    // Skip weekends (optional - can be configured)
    if (currentDate.getDay() === 0 || currentDate.getDay() === 6) {
      currentDate.setDate(currentDate.getDate() + 1)
      continue
    }

    for (let hour = businessStart; hour < businessEnd; hour++) {
      for (let minute = 0; minute < 60; minute += slotInterval) {
        const slotStart = new Date(currentDate)
        slotStart.setHours(hour, minute, 0, 0)

        const slotEnd = new Date(slotStart)
        slotEnd.setMinutes(slotEnd.getMinutes() + durationMinutes)

        // Don't create slots that extend beyond business hours
        if (slotEnd.getHours() > businessEnd) {
          break
        }

        slots.push({
          start_time: slotStart.toISOString(),
          end_time: slotEnd.toISOString(),
          is_available: true, // Will be checked later
        })
      }
    }

    currentDate.setDate(currentDate.getDate() + 1)
  }

  return slots
}

// Create Room Booking
export async function createRoomBooking(bookingData: CreateRoomBookingData): Promise<RoomBooking> {
  try {
    console.log("🔄 Creating room booking:", bookingData)

    // First, check if room is available
    const isAvailable = await checkRoomAvailability(bookingData.room_id, bookingData.start_time, bookingData.end_time)

    if (!isAvailable) {
      throw new Error("Room is not available for the selected time slot")
    }

    // Create the room booking
    const { data: roomBooking, error: bookingError } = await supabase
      .from("room_bookings")
      .insert([
        {
          room_id: bookingData.room_id,
          appointment_id: bookingData.appointment_id,
          client_id: bookingData.client_id,
          staff_id: bookingData.staff_id,
          booking_type: bookingData.booking_type,
          title: bookingData.title,
          description: bookingData.description,
          start_time: bookingData.start_time,
          end_time: bookingData.end_time,
          status: "confirmed",
        },
      ])
      .select(`
        *,
        room:rooms(
          id,
          name,
          room_type:room_types(id, name, color, icon),
          location:locations(id, name)
        ),
        client:client_profiles(id, full_name, email, phone),
        appointment:appointments(id, total_amount, payment_status)
      `)
      .single()

    if (bookingError) {
      console.error("Error creating room booking:", bookingError)
      throw new Error("Failed to create room booking")
    }

    // Create equipment bookings if specified
    if (bookingData.equipment_requirements && bookingData.equipment_requirements.length > 0) {
      const equipmentBookings = []

      for (const equipReq of bookingData.equipment_requirements) {
        // Check equipment availability
        const isEquipmentAvailable = await checkEquipmentAvailability(
          equipReq.equipment_id,
          equipReq.quantity,
          bookingData.start_time,
          bookingData.end_time,
        )

        if (!isEquipmentAvailable) {
          // Log conflict but don't fail the booking
          await logBookingConflict({
            conflict_type: "equipment_shortage",
            severity: "medium",
            room_booking_id: roomBooking.id,
            equipment_id: equipReq.equipment_id,
            title: "Equipment shortage detected",
            description: `Not enough ${equipReq.equipment_id} available for booking`,
          })
        }

        equipmentBookings.push({
          equipment_id: equipReq.equipment_id,
          room_booking_id: roomBooking.id,
          quantity_reserved: equipReq.quantity,
          start_time: bookingData.start_time,
          end_time: bookingData.end_time,
          status: "reserved",
        })
      }

      if (equipmentBookings.length > 0) {
        const { error: equipmentError } = await supabase.from("equipment_bookings").insert(equipmentBookings)

        if (equipmentError) {
          console.error("Error creating equipment bookings:", equipmentError)
          // Don't fail the room booking, just log the error
        }
      }
    }

    console.log("✅ Room booking created successfully:", roomBooking.id)
    return roomBooking as RoomBooking
  } catch (error) {
    console.error("Error in createRoomBooking:", error)
    throw error
  }
}

// Get Room Bookings
export async function getRoomBookings(
  filters: {
    room_id?: string
    location_id?: string
    start_date?: string
    end_date?: string
    status?: string
    booking_type?: string
  } = {},
): Promise<RoomBooking[]> {
  try {
    let query = supabase
      .from("room_bookings")
      .select(`
        *,
        room:rooms(
          id,
          name,
          room_type:room_types(id, name, color, icon),
          location:locations(id, name)
        ),
        client:client_profiles(id, full_name, email, phone),
        appointment:appointments(id, total_amount, payment_status),
        equipment_bookings(
          id,
          equipment_id,
          quantity_reserved,
          status,
          equipment:equipment(id, name, is_portable)
        )
      `)
      .order("start_time", { ascending: true })

    if (filters.room_id) {
      query = query.eq("room_id", filters.room_id)
    }

    if (filters.location_id) {
      query = query.eq("room.location_id", filters.location_id)
    }

    if (filters.start_date) {
      query = query.gte("start_time", filters.start_date)
    }

    if (filters.end_date) {
      query = query.lte("end_time", filters.end_date)
    }

    if (filters.status) {
      query = query.eq("status", filters.status)
    }

    if (filters.booking_type) {
      query = query.eq("booking_type", filters.booking_type)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching room bookings:", error)
      throw new Error("Failed to fetch room bookings")
    }

    return bookings as RoomBooking[]
  } catch (error) {
    console.error("Error in getRoomBookings:", error)
    throw error
  }
}

// Update Room Booking Status
export async function updateRoomBookingStatus(
  bookingId: string,
  status: RoomBooking["status"],
  notes?: string,
): Promise<boolean> {
  try {
    const updates: any = {
      status,
      updated_at: new Date().toISOString(),
    }

    if (notes) {
      updates.description = notes
    }

    const { error } = await supabase.from("room_bookings").update(updates).eq("id", bookingId)

    if (error) {
      console.error("Error updating room booking status:", error)
      throw new Error("Failed to update room booking status")
    }

    // Update related equipment bookings
    if (status === "cancelled") {
      await supabase.from("equipment_bookings").update({ status: "cancelled" }).eq("room_booking_id", bookingId)
    }

    return true
  } catch (error) {
    console.error("Error in updateRoomBookingStatus:", error)
    throw error
  }
}

// Cancel Room Booking
export async function cancelRoomBooking(bookingId: string, reason?: string): Promise<boolean> {
  try {
    return await updateRoomBookingStatus(bookingId, "cancelled", reason)
  } catch (error) {
    console.error("Error in cancelRoomBooking:", error)
    throw error
  }
}

// Log Booking Conflict
export async function logBookingConflict(conflictData: {
  conflict_type: BookingConflict["conflict_type"]
  severity: BookingConflict["severity"]
  room_booking_id?: string
  conflicting_booking_id?: string
  equipment_id?: string
  title: string
  description?: string
}): Promise<BookingConflict> {
  try {
    const { data: conflict, error } = await supabase.from("booking_conflicts").insert([conflictData]).select().single()

    if (error) {
      console.error("Error logging booking conflict:", error)
      throw new Error("Failed to log booking conflict")
    }

    return conflict as BookingConflict
  } catch (error) {
    console.error("Error in logBookingConflict:", error)
    throw error
  }
}

// Get Booking Conflicts
export async function getBookingConflicts(
  filters: {
    status?: string
    severity?: string
    room_id?: string
  } = {},
): Promise<BookingConflict[]> {
  try {
    let query = supabase
      .from("booking_conflicts")
      .select(`
        *,
        room_booking:room_bookings(
          id,
          title,
          start_time,
          end_time,
          room:rooms(id, name)
        ),
        conflicting_booking:room_bookings!conflicting_booking_id(
          id,
          title,
          start_time,
          end_time,
          room:rooms(id, name)
        ),
        equipment:equipment(id, name)
      `)
      .order("created_at", { ascending: false })

    if (filters.status) {
      query = query.eq("status", filters.status)
    }

    if (filters.severity) {
      query = query.eq("severity", filters.severity)
    }

    const { data: conflicts, error } = await query

    if (error) {
      console.error("Error fetching booking conflicts:", error)
      throw new Error("Failed to fetch booking conflicts")
    }

    return conflicts as BookingConflict[]
  } catch (error) {
    console.error("Error in getBookingConflicts:", error)
    throw error
  }
}

// Resolve Booking Conflict
export async function resolveBookingConflict(
  conflictId: string,
  resolutionNotes: string,
  resolvedBy: string,
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("booking_conflicts")
      .update({
        status: "resolved",
        resolution_notes: resolutionNotes,
        resolved_at: new Date().toISOString(),
        resolved_by: resolvedBy,
      })
      .eq("id", conflictId)

    if (error) {
      console.error("Error resolving booking conflict:", error)
      throw new Error("Failed to resolve booking conflict")
    }

    return true
  } catch (error) {
    console.error("Error in resolveBookingConflict:", error)
    throw error
  }
}
