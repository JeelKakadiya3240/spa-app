import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

const supabase = createServiceRoleClient()

export async function GET(request: NextRequest, { params }: { params: { treatmentId: string } }) {
  try {
    const { treatmentId } = params

    const { data: requirements, error } = await supabase
      .from("treatment_equipment_requirements")
      .select(`
        *,
        equipment:equipment(*)
      `)
      .eq("treatment_id", treatmentId)
      .order("is_primary", { ascending: false })
      .order("equipment(name)")

    if (error) {
      console.error("Error fetching treatment equipment requirements:", error)
      return NextResponse.json({ error: "Failed to fetch treatment equipment requirements" }, { status: 500 })
    }

    return NextResponse.json({ requirements })
  } catch (error) {
    console.error("Error in GET /api/treatments/[treatmentId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: { treatmentId: string } }) {
  try {
    const { treatmentId } = params
    const body = await request.json()
    const { equipment_id, is_required = true, is_primary = false } = body

    if (!equipment_id) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    // If this is being set as primary, unset any existing primary equipment
    if (is_primary) {
      await supabase
        .from("treatment_equipment_requirements")
        .update({ is_primary: false })
        .eq("treatment_id", treatmentId)
        .eq("is_primary", true)
    }

    const { data: requirement, error } = await supabase
      .from("treatment_equipment_requirements")
      .insert([
        {
          treatment_id: treatmentId,
          equipment_id,
          is_required,
          is_primary,
        },
      ])
      .select(`
        *,
        equipment:equipment(*)
      `)
      .single()

    if (error) {
      console.error("Error adding equipment requirement:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Equipment requirement already exists" }, { status: 409 })
      }
      return NextResponse.json({ error: "Failed to add equipment requirement" }, { status: 500 })
    }

    return NextResponse.json({ requirement }, { status: 201 })
  } catch (error) {
    console.error("Error in POST /api/treatments/[treatmentId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { treatmentId: string } }) {
  try {
    const { treatmentId } = params
    const body = await request.json()
    const { equipment_id, is_required, is_primary } = body

    if (!equipment_id) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    // If this is being set as primary, unset any existing primary equipment
    if (is_primary) {
      await supabase
        .from("treatment_equipment_requirements")
        .update({ is_primary: false })
        .eq("treatment_id", treatmentId)
        .eq("is_primary", true)
        .neq("equipment_id", equipment_id)
    }

    const { data: requirement, error } = await supabase
      .from("treatment_equipment_requirements")
      .update({
        is_required,
        is_primary,
      })
      .eq("treatment_id", treatmentId)
      .eq("equipment_id", equipment_id)
      .select(`
        *,
        equipment:equipment(*)
      `)
      .single()

    if (error) {
      console.error("Error updating equipment requirement:", error)
      return NextResponse.json({ error: "Failed to update equipment requirement" }, { status: 500 })
    }

    return NextResponse.json({ requirement })
  } catch (error) {
    console.error("Error in PUT /api/treatments/[treatmentId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { treatmentId: string } }) {
  try {
    const { treatmentId } = params
    const { searchParams } = new URL(request.url)
    const equipmentId = searchParams.get("equipment_id")

    if (!equipmentId) {
      return NextResponse.json({ error: "Equipment ID is required" }, { status: 400 })
    }

    const { error } = await supabase
      .from("treatment_equipment_requirements")
      .delete()
      .eq("treatment_id", treatmentId)
      .eq("equipment_id", equipmentId)

    if (error) {
      console.error("Error removing equipment requirement:", error)
      return NextResponse.json({ error: "Failed to remove equipment requirement" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in DELETE /api/treatments/[treatmentId]/equipment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
