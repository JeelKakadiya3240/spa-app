import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")

    if (!locationId) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    // Get treatments with their room and equipment requirements
    const { data: treatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        base_price,
        duration_minutes,
        is_active
      `)
      .eq("is_active", true)
      .order("name")

    if (treatmentsError) {
      console.error("Error fetching treatments:", treatmentsError)
      return NextResponse.json({ error: "Failed to fetch treatments" }, { status: 500 })
    }

    // Get room requirements for each treatment
    const treatmentIds = treatments.map((t) => t.id)
    const { data: roomRequirements, error: roomReqError } = await supabase
      .from("treatment_room_requirements")
      .select(`
        treatment_id,
        is_required,
        is_preferred,
        priority,
        room_types (
          id,
          name,
          color,
          icon
        )
      `)
      .in("treatment_id", treatmentIds)
      .order("priority")

    if (roomReqError) {
      console.error("Error fetching room requirements:", roomReqError)
      return NextResponse.json({ error: "Failed to fetch room requirements" }, { status: 500 })
    }

    // Get equipment requirements for each treatment
    const { data: equipmentRequirements, error: equipReqError } = await supabase
      .from("treatment_equipment_requirements")
      .select(`
        treatment_id,
        is_required,
        quantity_required,
        equipment (
          id,
          name,
          description
        )
      `)
      .in("treatment_id", treatmentIds)

    if (equipReqError) {
      console.error("Error fetching equipment requirements:", equipReqError)
      return NextResponse.json({ error: "Failed to fetch equipment requirements" }, { status: 500 })
    }

    // Combine the data
    const enhancedTreatments = treatments.map((treatment) => ({
      ...treatment,
      room_requirements: roomRequirements
        .filter((req) => req.treatment_id === treatment.id)
        .map((req) => ({
          room_type: req.room_types,
          is_required: req.is_required,
          is_preferred: req.is_preferred,
          priority: req.priority,
        })),
      equipment_requirements: equipmentRequirements
        .filter((req) => req.treatment_id === treatment.id)
        .map((req) => ({
          equipment: req.equipment,
          is_required: req.is_required,
          quantity_required: req.quantity_required,
        })),
    }))

    return NextResponse.json({
      success: true,
      treatments: enhancedTreatments,
    })
  } catch (error) {
    console.error("Error in enhanced treatments API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
