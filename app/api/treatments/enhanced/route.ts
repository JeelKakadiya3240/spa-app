import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")

    if (!locationId) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    // Get treatments with their room and equipment requirements
    const { data: treatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select(`
        *,
        treatment_categories (
          id,
          name,
          color,
          icon
        ),
        treatment_room_requirements (
          id,
          room_type_id,
          is_required,
          is_preferred,
          priority,
          room_types (
            id,
            name,
            color,
            icon
          )
        ),
        treatment_equipment_requirements (
          id,
          equipment_id,
          is_required,
          quantity_required,
          equipment (
            id,
            name,
            is_portable,
            requires_booking
          )
        ),
        treatment_addons (
          id,
          addon_id,
          is_default,
          addons (
            id,
            name,
            description,
            price,
            duration_minutes,
            requires_consent
          )
        )
      `)
      .eq("is_active", true)
      .order("name")

    if (treatmentsError) {
      console.error("Error fetching treatments:", treatmentsError)
      return NextResponse.json({ error: "Failed to fetch treatments" }, { status: 500 })
    }

    // Get available rooms for this location
    const { data: availableRooms, error: roomsError } = await supabase
      .from("rooms")
      .select(`
        id,
        name,
        room_number,
        capacity,
        room_type_id,
        room_types (
          id,
          name,
          color,
          icon
        ),
        room_equipment (
          equipment_id,
          quantity,
          equipment (
            id,
            name,
            is_portable
          )
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("room_number")

    if (roomsError) {
      console.error("Error fetching rooms:", roomsError)
      return NextResponse.json({ error: "Failed to fetch rooms" }, { status: 500 })
    }

    // Enhance treatments with availability info
    const enhancedTreatments = treatments?.map((treatment) => {
      // Find compatible rooms for this treatment
      const compatibleRooms =
        availableRooms?.filter((room) => {
          // Check if room type matches treatment requirements
          const roomRequirements = treatment.treatment_room_requirements || []
          if (roomRequirements.length === 0) return true // No specific room requirements

          return roomRequirements.some((req) => req.room_type_id === room.room_type_id)
        }) || []

      // Check equipment availability
      const equipmentRequirements = treatment.treatment_equipment_requirements || []
      const equipmentAvailable = equipmentRequirements.every((req) => {
        if (!req.is_required) return true

        // Check if any compatible room has this equipment
        return compatibleRooms.some((room) => {
          const roomEquipment = room.room_equipment || []
          const hasEquipment = roomEquipment.find((re) => re.equipment_id === req.equipment_id)
          return hasEquipment && hasEquipment.quantity >= req.quantity_required
        })
      })

      return {
        ...treatment,
        compatible_rooms_count: compatibleRooms.length,
        equipment_available: equipmentAvailable,
        can_be_booked: compatibleRooms.length > 0 && equipmentAvailable,
      }
    })

    return NextResponse.json({
      treatments: enhancedTreatments,
      available_rooms: availableRooms,
    })
  } catch (error) {
    console.error("Error in enhanced treatments API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
