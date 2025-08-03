import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const location_id = searchParams.get("location_id")
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        category,
        duration,
        base_price,
        is_active,
        created_at,
        updated_at,
        treatment_location_settings(
          id,
          location_id,
          custom_price,
          is_available,
          location:locations(
            id,
            name,
            slug
          )
        ),
        treatment_equipment_requirements(
          id,
          equipment_id,
          is_required,
          equipment:equipment(
            id,
            name,
            description,
            category
          )
        )
      `)
      .order("category")
      .order("name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (category) {
      query = query.eq("category", category)
    }

    const { data: treatments, error } = await query

    if (error) {
      console.error("Error fetching treatments:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch treatments",
          details: error.message,
        },
        { status: 500 },
      )
    }

    // Process treatments to include location-specific pricing and availability
    const processedTreatments = (treatments || []).map((treatment) => {
      const locationSettings = treatment.treatment_location_settings || []
      const equipmentRequirements = treatment.treatment_equipment_requirements || []

      // Filter by location if specified
      let filteredLocationSettings = locationSettings
      if (location_id) {
        filteredLocationSettings = locationSettings.filter(
          (setting) => setting.location_id === Number.parseInt(location_id),
        )
      }

      // Calculate pricing for each location
      const locationPricing = filteredLocationSettings.map((setting) => ({
        location_id: setting.location_id,
        location_name: setting.location?.name,
        location_slug: setting.location?.slug,
        price: setting.custom_price || treatment.base_price,
        is_available: setting.is_available,
      }))

      // Get required equipment
      const requiredEquipment = equipmentRequirements
        .filter((req) => req.is_required)
        .map((req) => ({
          equipment_id: req.equipment_id,
          name: req.equipment?.name,
          description: req.equipment?.description,
          category: req.equipment?.category,
        }))

      return {
        id: treatment.id,
        name: treatment.name,
        description: treatment.description,
        category: treatment.category,
        duration: treatment.duration,
        base_price: treatment.base_price,
        is_active: treatment.is_active,
        location_pricing: locationPricing,
        required_equipment: requiredEquipment,
        available_locations: locationPricing.filter((loc) => loc.is_available).length,
        price_range: {
          min: Math.min(...locationPricing.map((loc) => loc.price), treatment.base_price),
          max: Math.max(...locationPricing.map((loc) => loc.price), treatment.base_price),
        },
        created_at: treatment.created_at,
        updated_at: treatment.updated_at,
      }
    })

    // Group by category
    const treatmentsByCategory = processedTreatments.reduce(
      (acc, treatment) => {
        const categoryName = treatment.category || "Uncategorized"
        if (!acc[categoryName]) {
          acc[categoryName] = []
        }
        acc[categoryName].push(treatment)
        return acc
      },
      {} as Record<string, any[]>,
    )

    // Get unique categories
    const categories = Array.from(new Set(processedTreatments.map((t) => t.category).filter(Boolean)))

    return NextResponse.json({
      success: true,
      treatments: processedTreatments,
      treatments_by_category: treatmentsByCategory,
      categories,
      total_count: processedTreatments.length,
      filters_applied: {
        category,
        location_id: location_id ? Number.parseInt(location_id) : null,
        include_inactive,
      },
    })
  } catch (error) {
    console.error("Enhanced treatments API error:", error)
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
    const {
      name,
      description,
      category,
      duration,
      base_price,
      location_settings = [],
      equipment_requirements = [],
    } = body

    if (!name || !category || !duration || base_price === undefined) {
      return NextResponse.json(
        {
          success: false,
          error: "name, category, duration, and base_price are required",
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
        category,
        duration,
        base_price,
        is_active: true,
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

    // Add location settings if provided
    if (location_settings.length > 0) {
      const locationData = location_settings.map((setting: any) => ({
        treatment_id: treatment.id,
        location_id: setting.location_id,
        custom_price: setting.custom_price || treatment.base_price,
        is_available: setting.is_available !== false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: locationError } = await supabase.from("treatment_location_settings").insert(locationData)

      if (locationError) {
        console.error("Error adding location settings:", locationError)
        // Don't fail the entire operation
      }
    }

    // Add equipment requirements if provided
    if (equipment_requirements.length > 0) {
      const equipmentData = equipment_requirements.map((req: any) => ({
        treatment_id: treatment.id,
        equipment_id: req.equipment_id,
        is_required: req.is_required !== false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: equipmentError } = await supabase.from("treatment_equipment_requirements").insert(equipmentData)

      if (equipmentError) {
        console.error("Error adding equipment requirements:", equipmentError)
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
    console.error("Create treatment error:", error)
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

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, description, category, duration, base_price, is_active } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
        },
        { status: 400 },
      )
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (category !== undefined) updateData.category = category
    if (duration !== undefined) updateData.duration = duration
    if (base_price !== undefined) updateData.base_price = base_price
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: treatment, error } = await supabase
      .from("treatments")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating treatment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update treatment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      treatment,
      message: "Treatment updated successfully",
    })
  } catch (error) {
    console.error("Update treatment error:", error)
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

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
        },
        { status: 400 },
      )
    }

    // Soft delete by setting is_active to false
    const { data: treatment, error } = await supabase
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
      return NextResponse.json(
        {
          success: false,
          error: "Failed to delete treatment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      treatment,
      message: "Treatment deleted successfully",
    })
  } catch (error) {
    console.error("Delete treatment error:", error)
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
