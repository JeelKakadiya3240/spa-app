import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const categoryId = searchParams.get("category_id")
    const active = searchParams.get("active")
    const search = searchParams.get("search")

    let query = supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        is_active,
        category:treatment_categories(
          id,
          name,
          color
        ),
        equipment_requirements:treatment_equipment_requirements(
          equipment:equipment(
            id,
            name,
            type
          )
        )
      `)
      .eq("is_active", true)

    if (categoryId) {
      query = query.eq("category_id", categoryId)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    // If location_id is provided, filter treatments available at that location
    if (locationId) {
      // This would require a location_treatments junction table
      // For now, return all active treatments
    }

    const { data: treatments, error } = await query.order("name")

    if (error) {
      console.error("Error fetching treatments:", error)
      return NextResponse.json({ error: "Failed to fetch treatments" }, { status: 500 })
    }

    // If location_id is provided, filter treatments based on available equipment at that location
    let filteredTreatments = treatments || []

    if (locationId && treatments) {
      // Get equipment available at the location
      const { data: locationEquipment, error: equipmentError } = await supabase
        .from("room_equipment")
        .select(
          `
          equipment_id,
          rooms:room_id (
            location_id
          )
        `,
        )
        .eq("rooms.location_id", locationId)

      if (!equipmentError && locationEquipment) {
        const availableEquipmentIds = new Set(locationEquipment.map((re) => re.equipment_id))

        // Filter treatments that have all required equipment available
        filteredTreatments = treatments.filter((treatment) => {
          if (!treatment.equipment_requirements?.length) {
            return true // No equipment requirements
          }

          return treatment.equipment_requirements.every((req: any) => availableEquipmentIds.has(req.equipment.id))
        })
      }
    }

    return NextResponse.json({
      success: true,
      treatments: filteredTreatments,
      count: filteredTreatments.length,
      total_available: treatments?.length || 0,
    })
  } catch (error) {
    console.error("Enhanced treatments API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, category_id, base_price, duration, equipment_requirements = [], is_active = true } = body

    if (!name || !description || !base_price || !duration) {
      return NextResponse.json(
        {
          error: "Missing required fields",
          required: ["name", "description", "base_price", "duration"],
        },
        { status: 400 },
      )
    }

    // Check for existing treatment with same name
    const { data: existingTreatment, error: checkError } = await supabase
      .from("treatments")
      .select("id, name")
      .eq("name", name)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Error checking existing treatment:", checkError)
      return NextResponse.json({ error: "Failed to check existing treatment" }, { status: 500 })
    }

    if (existingTreatment) {
      return NextResponse.json(
        {
          error: "A treatment with this name already exists",
        },
        { status: 409 },
      )
    }

    // Create the treatment
    const { data: treatment, error: treatmentError } = await supabase
      .from("treatments")
      .insert([
        {
          name,
          description,
          category_id: category_id || null,
          base_price: Number.parseFloat(base_price),
          duration: Number.parseInt(duration),
          is_active,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (treatmentError) {
      console.error("Error creating treatment:", treatmentError)
      return NextResponse.json(
        {
          error: "Failed to create treatment",
          details: treatmentError.message,
        },
        { status: 500 },
      )
    }

    // Add equipment requirements if provided
    if (equipment_requirements.length > 0) {
      const equipmentRequirements = equipment_requirements.map((equipmentId: string) => ({
        treatment_id: treatment.id,
        equipment_id: equipmentId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: requirementsError } = await supabase
        .from("treatment_equipment_requirements")
        .insert(equipmentRequirements)

      if (requirementsError) {
        console.error("Error adding equipment requirements:", requirementsError)
        // Don't fail the entire operation, just log the error
      }
    }

    // Fetch the complete treatment with relationships
    const { data: completeTreatment, error: fetchError } = await supabase
      .from("treatments")
      .select(
        `
        *,
        treatment_categories:category_id (
          id,
          name,
          description,
          color
        ),
        treatment_equipment_requirements (
          equipment:equipment_id (
            id,
            name,
            description,
            is_portable
          )
        )
      `,
      )
      .eq("id", treatment.id)
      .single()

    return NextResponse.json(
      {
        success: true,
        treatment: completeTreatment || treatment,
        message: "Treatment created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Treatment creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, description, category_id, base_price, duration, equipment_requirements, is_active } = body

    if (!id) {
      return NextResponse.json({ error: "Treatment ID is required" }, { status: 400 })
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (category_id !== undefined) updateData.category_id = category_id
    if (base_price !== undefined) updateData.base_price = Number.parseFloat(base_price)
    if (duration !== undefined) updateData.duration = Number.parseInt(duration)
    if (is_active !== undefined) updateData.is_active = is_active

    const { data, error } = await supabase.from("treatments").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("Error updating treatment:", error)
      return NextResponse.json({ error: "Failed to update treatment" }, { status: 500 })
    }

    // Update equipment requirements if provided
    if (equipment_requirements !== undefined) {
      // Delete existing requirements
      await supabase.from("treatment_equipment_requirements").delete().eq("treatment_id", id)

      // Add new requirements
      if (equipment_requirements.length > 0) {
        const newRequirements = equipment_requirements.map((equipmentId: string) => ({
          treatment_id: id,
          equipment_id: equipmentId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }))

        await supabase.from("treatment_equipment_requirements").insert(newRequirements)
      }
    }

    return NextResponse.json({
      success: true,
      treatment: data,
      message: "Treatment updated successfully",
    })
  } catch (error) {
    console.error("Update treatment error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Treatment ID is required" }, { status: 400 })
    }

    // Soft delete by setting is_active to false
    const { data, error } = await supabase
      .from("treatments")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting treatment:", error)
      return NextResponse.json({ error: "Failed to delete treatment" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      treatment: data,
      message: "Treatment deleted successfully",
    })
  } catch (error) {
    console.error("Delete treatment error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
