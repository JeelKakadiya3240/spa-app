import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const location_id = searchParams.get("location_id")
    const category_id = searchParams.get("category_id")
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
        consent_required,
        consent_text,
        is_active,
        created_at,
        updated_at,
        treatment_categories:treatment_categories(
          id,
          name,
          color,
          description
        ),
        equipment_requirements:treatment_equipment_requirements(
          equipment:equipment(
            id,
            name,
            description,
            is_portable
          )
        )
      `)
      .order("name")

    if (active !== null) {
      query = query.eq("is_active", active === "true")
    }

    if (category_id) {
      query = query.eq("treatment_categories", category_id)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    const { data: treatments, error } = await query

    if (error) {
      console.error("Error fetching treatments:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch treatments",
        },
        { status: 500 },
      )
    }

    let filteredTreatments = treatments || []

    // Filter by location availability if location_id is provided
    if (location_id && treatments) {
      const { data: locationTreatments, error: locationError } = await supabase
        .from("location_treatments")
        .select("treatment_id, is_active, price, duration_minutes")
        .eq("location_id", location_id)
        .eq("is_active", true)

      if (!locationError && locationTreatments) {
        const availableTreatmentIds = new Set(locationTreatments.map((lt) => lt.treatment_id))

        filteredTreatments = treatments
          .filter((treatment) => availableTreatmentIds.has(treatment.id))
          .map((treatment) => {
            const locationTreatment = locationTreatments.find((lt) => lt.treatment_id === treatment.id)
            return {
              ...treatment,
              location_price: locationTreatment?.price || treatment.base_price,
              location_duration: locationTreatment?.duration_minutes || treatment.duration,
            }
          })
      }
    }

    return NextResponse.json({
      success: true,
      treatments: filteredTreatments,
      count: filteredTreatments.length,
      total_available: treatments?.length || 0,
      filters_applied: {
        location_id: !!location_id,
        category_id: !!category_id,
        search: !!search,
      },
    })
  } catch (error) {
    console.error("Enhanced treatments API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      description,
      base_price,
      duration,
      treatment_categories,
      consent_required = false,
      consent_text,
      equipment_requirements = [],
      location_settings = [],
      is_active = true,
    } = body

    if (!name || !base_price || !duration) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          required: ["name", "base_price", "duration"],
        },
        { status: 400 },
      )
    }

    // Create the treatment
    const { data: treatment, error: treatmentError } = await supabase
      .from("treatments")
      .insert({
        name,
        description,
        base_price: Number.parseFloat(base_price),
        duration: Number.parseInt(duration),
        treatment_categories: treatment_categories,
        consent_required,
        consent_text,
        is_active,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (treatmentError) {
      console.error("Error creating treatment:", treatmentError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create treatment",
          details: treatmentError.message,
        },
        { status: 500 },
      )
    }

    // Add equipment requirements if provided
    if (equipment_requirements.length > 0) {
      const equipmentReqs = equipment_requirements.map((equipmentId: string) => ({
        treatment_id: treatment.id,
        equipment_id: equipmentId,
        created_at: new Date().toISOString(),
      }))

      const { error: equipmentError } = await supabase.from("treatment_equipment_requirements").insert(equipmentReqs)

      if (equipmentError) {
        console.error("Error adding equipment requirements:", equipmentError)
        // Don't fail the entire operation
      }
    }

    // Add location settings if provided
    if (location_settings.length > 0) {
      const locationTreatments = location_settings.map((setting: any) => ({
        treatment_id: treatment.id,
        location_id: setting.location_id,
        is_active: setting.is_active !== false,
        price: setting.price || null,
        duration_minutes: setting.duration_minutes || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: locationError } = await supabase.from("location_treatments").insert(locationTreatments)

      if (locationError) {
        console.error("Error adding location settings:", locationError)
        // Don't fail the entire operation
      }
    }

    return NextResponse.json(
      {
        success: true,
        treatment,
        message: "Treatment created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Treatment creation error:", error)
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
    const { id, name, description, category_id, base_price, duration, equipment_requirements, is_active } = body

    if (!id) {
      return NextResponse.json({ error: "Treatment ID is required" }, { status: 400 })
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (category_id !== undefined) updateData.treatment_categories = category_id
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
