import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const location_id = searchParams.get("location_id")
    const category_id = searchParams.get("category_id")
    const include_inactive = searchParams.get("include_inactive") === "true"

    // Build the query
    let query = supabase.from("treatments").select(`
        id,
        name,
        description,
        base_price,
        duration,
        is_active,
        category_id,
        created_at,
        updated_at,
        category:treatment_categories(
          id,
          name,
          description,
          color
        ),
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
        treatment_addon_associations(
          id,
          addon_id,
          is_required,
          addon:treatment_addons(
            id,
            name,
            description,
            price,
            is_active
          )
        )
      `)

    // Apply filters
    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (category_id) {
      query = query.eq("category_id", category_id)
    }

    // Order by category and name
    query = query.order("category_id").order("name")

    const { data: treatments, error } = await query

    if (error) {
      console.error("Error fetching enhanced treatments:", error)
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
      const addons = (treatment.treatment_addon_associations || [])
        .filter((assoc) => assoc.addon && assoc.addon.is_active)
        .map((assoc) => ({
          ...assoc.addon,
          is_required: assoc.is_required,
          association_id: assoc.id,
        }))

      // If location_id is specified, get location-specific data
      let locationSpecific = null
      if (location_id) {
        const locationSetting = locationSettings.find((setting) => setting.location_id === Number.parseInt(location_id))
        if (locationSetting) {
          locationSpecific = {
            location_id: locationSetting.location_id,
            location_name: locationSetting.location?.name,
            custom_price: locationSetting.custom_price,
            effective_price: locationSetting.custom_price || treatment.base_price,
            is_available: locationSetting.is_available,
          }
        }
      }

      return {
        id: treatment.id,
        name: treatment.name,
        description: treatment.description,
        base_price: treatment.base_price,
        duration: treatment.duration,
        is_active: treatment.is_active,
        category_id: treatment.category_id,
        category: treatment.category,
        addons,
        location_settings: locationSettings,
        location_specific: locationSpecific,
        available_locations: locationSettings
          .filter((setting) => setting.is_available)
          .map((setting) => ({
            location_id: setting.location_id,
            location_name: setting.location?.name,
            location_slug: setting.location?.slug,
            custom_price: setting.custom_price,
            effective_price: setting.custom_price || treatment.base_price,
          })),
        created_at: treatment.created_at,
        updated_at: treatment.updated_at,
      }
    })

    // Filter by location availability if location_id is specified
    const filteredTreatments = location_id
      ? processedTreatments.filter((treatment) => treatment.location_specific?.is_available)
      : processedTreatments

    // Group by category for easier frontend consumption
    const treatmentsByCategory = filteredTreatments.reduce(
      (acc, treatment) => {
        const categoryName = treatment.category?.name || "Uncategorized"
        if (!acc[categoryName]) {
          acc[categoryName] = {
            category: treatment.category,
            treatments: [],
          }
        }
        acc[categoryName].treatments.push(treatment)
        return acc
      },
      {} as Record<string, any>,
    )

    return NextResponse.json({
      success: true,
      treatments: filteredTreatments,
      treatments_by_category: treatmentsByCategory,
      total_count: filteredTreatments.length,
      filters_applied: {
        location_id: location_id ? Number.parseInt(location_id) : null,
        category_id: category_id ? Number.parseInt(category_id) : null,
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
      base_price,
      duration,
      category_id,
      location_settings = [],
      addon_associations = [],
    } = body

    if (!name || !base_price || !duration) {
      return NextResponse.json(
        {
          success: false,
          error: "name, base_price, and duration are required",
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
        base_price,
        duration,
        category_id,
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

    // Create location settings if provided
    if (location_settings.length > 0) {
      const locationSettingsData = location_settings.map((setting: any) => ({
        treatment_id: treatment.id,
        location_id: setting.location_id,
        custom_price: setting.custom_price || null,
        is_available: setting.is_available !== false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: settingsError } = await supabase.from("treatment_location_settings").insert(locationSettingsData)

      if (settingsError) {
        console.error("Error creating location settings:", settingsError)
        // Don't fail the entire operation, but log the error
      }
    }

    // Create addon associations if provided
    if (addon_associations.length > 0) {
      const addonAssociationsData = addon_associations.map((assoc: any) => ({
        treatment_id: treatment.id,
        addon_id: assoc.addon_id,
        is_required: assoc.is_required || false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: addonsError } = await supabase.from("treatment_addon_associations").insert(addonAssociationsData)

      if (addonsError) {
        console.error("Error creating addon associations:", addonsError)
        // Don't fail the entire operation, but log the error
      }
    }

    // Fetch the complete treatment with all relationships
    const { data: completeTreatment, error: fetchError } = await supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        is_active,
        category_id,
        created_at,
        updated_at,
        category:treatment_categories(
          id,
          name,
          description,
          color
        ),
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
        treatment_addon_associations(
          id,
          addon_id,
          is_required,
          addon:treatment_addons(
            id,
            name,
            description,
            price,
            is_active
          )
        )
      `)
      .eq("id", treatment.id)
      .single()

    if (fetchError) {
      console.error("Error fetching complete treatment:", fetchError)
      // Return the basic treatment if we can't fetch the complete one
    }

    return NextResponse.json(
      {
        success: true,
        treatment: completeTreatment || treatment,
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
