"use server"

import { createClient } from "@supabase/supabase-js"

interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface CreateLocationData {
  name: string
  slug?: string
  address: string
  city: string
  state: string
  zipCode: string
  phone: string
  email: string
}

interface UpdateLocationData {
  name?: string
  slug?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  phone?: string
  email?: string
}

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function createLocation(locationData: CreateLocationData) {
  try {
    // Generate slug if not provided
    let slug = locationData.slug
    if (!slug) {
      slug = await generateUniqueSlug(locationData.name)
    } else {
      // Validate provided slug
      const isValid = await validateLocationSlug(slug)
      if (!isValid) {
        return { error: "Slug already exists. Please choose a different slug." }
      }
    }

    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .insert({
        name: locationData.name,
        slug: slug,
        address: locationData.address,
        city: locationData.city,
        state: locationData.state,
        zip_code: locationData.zipCode,
        phone: locationData.phone,
        email: locationData.email,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error creating location:", error)
    return { error: "Failed to create location" }
  }
}

export async function getLocations(includeInactive = false) {
  try {
    let query = supabaseAdmin.from("locations").select("*").order("name", { ascending: true })

    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data: locations, error } = await query

    if (error) {
      return { error: error.message }
    }

    return { success: true, locations }
  } catch (error) {
    console.error("Error fetching locations:", error)
    return { error: "Failed to fetch locations" }
  }
}

export async function updateLocation(locationId: string, locationData: UpdateLocationData) {
  try {
    // If slug is being updated, validate it
    if (locationData.slug) {
      const isValid = await validateLocationSlug(locationData.slug, locationId)
      if (!isValid) {
        return { error: "Slug already exists. Please choose a different slug." }
      }
    }

    const updateData: any = {}
    if (locationData.name) updateData.name = locationData.name
    if (locationData.slug) updateData.slug = locationData.slug
    if (locationData.address) updateData.address = locationData.address
    if (locationData.city) updateData.city = locationData.city
    if (locationData.state) updateData.state = locationData.state
    if (locationData.zipCode) updateData.zip_code = locationData.zipCode
    if (locationData.phone) updateData.phone = locationData.phone
    if (locationData.email) updateData.email = locationData.email

    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .update(updateData)
      .eq("id", locationId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error updating location:", error)
    return { error: "Failed to update location" }
  }
}

export async function deactivateLocation(locationId: string) {
  try {
    // Check for dependencies before deactivating
    const dependencies = await checkLocationDependencies(locationId)
    if (dependencies.hasActiveDependencies) {
      return {
        error: `Cannot deactivate location. It has ${dependencies.activeStaff} active staff members and ${dependencies.recentForms} recent forms.`,
      }
    }

    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .update({ is_active: false })
      .eq("id", locationId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error deactivating location:", error)
    return { error: "Failed to deactivate location" }
  }
}

export async function getLocationById(locationId: string) {
  try {
    const { data: location, error } = await supabaseAdmin.from("locations").select("*").eq("id", locationId).single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error fetching location:", error)
    return { error: "Failed to fetch location" }
  }
}

export async function getLocationBySlug(slug: string) {
  try {
    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error fetching location by slug:", error)
    return { error: "Failed to fetch location" }
  }
}

export async function deleteLocation(locationId: string) {
  try {
    // Check for any dependencies before deletion
    const dependencies = await checkLocationDependencies(locationId)
    if (dependencies.hasAnyData) {
      return {
        error: `Cannot delete location. It has historical data including ${dependencies.totalForms} forms and ${dependencies.totalStaff} staff assignments.`,
      }
    }

    const { error } = await supabaseAdmin.from("locations").delete().eq("id", locationId)

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error deleting location:", error)
    return { error: "Failed to delete location" }
  }
}

export async function getLocationStats(locationId: string, days = 30) {
  try {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    // Get form stats
    const { data: forms, error: formsError } = await supabaseAdmin
      .from("first_visit_forms")
      .select("id, total_amount, created_at")
      .eq("location_id", locationId)
      .gte("created_at", startDate.toISOString())

    if (formsError) {
      console.warn("Error fetching form stats:", formsError.message)
    }

    // Get staff count
    const { data: staff, error: staffError } = await supabaseAdmin
      .from("user_locations")
      .select("user_id")
      .eq("location_id", locationId)

    if (staffError) {
      console.warn("Error fetching staff stats:", staffError.message)
    }

    const totalForms = forms?.length || 0
    const totalRevenue = forms?.reduce((sum, form) => sum + (form.total_amount || 0), 0) || 0
    const totalStaff = staff?.length || 0

    return {
      success: true,
      stats: {
        totalForms,
        totalRevenue,
        totalStaff,
        period: days,
      },
    }
  } catch (error) {
    console.error("Error fetching location stats:", error)
    return { error: "Failed to fetch location stats" }
  }
}

async function validateLocationSlug(slug: string, excludeLocationId?: string) {
  try {
    let query = supabaseAdmin.from("locations").select("id").eq("slug", slug)

    if (excludeLocationId) {
      query = query.neq("id", excludeLocationId)
    }

    const { data, error } = await query.single()

    if (error && error.code === "PGRST116") {
      // No matching record found, slug is available
      return true
    }

    if (error) {
      console.error("Error validating slug:", error)
      return false
    }

    // Found a matching record, slug is taken
    return false
  } catch (error) {
    console.error("Error validating slug:", error)
    return false
  }
}

async function generateUniqueSlug(name: string) {
  // Create base slug from name
  const baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()

  let slug = baseSlug
  let counter = 1

  // Keep trying until we find a unique slug
  while (!(await validateLocationSlug(slug))) {
    slug = `${baseSlug}-${counter}`
    counter++
  }

  return slug
}

async function checkLocationDependencies(locationId: string) {
  try {
    // Check for active staff
    const { data: activeStaff, error: staffError } = await supabaseAdmin
      .from("user_locations")
      .select("user_id")
      .eq("location_id", locationId)

    if (staffError) {
      console.warn("Error checking staff dependencies:", staffError.message)
    }

    // Check for recent forms (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const { data: recentForms, error: formsError } = await supabaseAdmin
      .from("first_visit_forms")
      .select("id")
      .eq("location_id", locationId)
      .gte("created_at", thirtyDaysAgo.toISOString())

    if (formsError) {
      console.warn("Error checking form dependencies:", formsError.message)
    }

    // Check for any historical forms
    const { data: allForms, error: allFormsError } = await supabaseAdmin
      .from("first_visit_forms")
      .select("id")
      .eq("location_id", locationId)

    if (allFormsError) {
      console.warn("Error checking all form dependencies:", allFormsError.message)
    }

    const activeStaffCount = activeStaff?.length || 0
    const recentFormsCount = recentForms?.length || 0
    const totalFormsCount = allForms?.length || 0
    const totalStaffCount = activeStaff?.length || 0

    return {
      hasActiveDependencies: activeStaffCount > 0 || recentFormsCount > 0,
      hasAnyData: totalFormsCount > 0 || totalStaffCount > 0,
      activeStaff: activeStaffCount,
      recentForms: recentFormsCount,
      totalForms: totalFormsCount,
      totalStaff: totalStaffCount,
    }
  } catch (error) {
    console.error("Error checking location dependencies:", error)
    return {
      hasActiveDependencies: true, // Err on the side of caution
      hasAnyData: true,
      activeStaff: 0,
      recentForms: 0,
      totalForms: 0,
      totalStaff: 0,
    }
  }
}
