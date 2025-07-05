"use server"

import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

interface CreateLocationData {
  name: string
  address: string
  city: string
  state: string
  zipCode: string
  phone: string
  email: string
  slug?: string
}

interface UpdateLocationData {
  id: string
  name?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  phone?: string
  email?: string
  slug?: string
  isActive?: boolean
}

interface LocationTreatment {
  id: string
  treatment_id: string
  price_adjustment: number
  is_available: boolean
  treatment: {
    id: string
    name: string
    description: string
    base_price: number
    duration: number
    category: string
  }
}

interface LocationAddon {
  id: string
  addon_id: string
  price_adjustment: number
  is_available: boolean
  addon: {
    id: string
    name: string
    description: string
    base_price: number
    category: string
  }
}

export interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface StaffMember {
  user_id: string
  first_name: string
  last_name: string
  email: string
  role: string
  is_active: boolean
  assigned_at: string
}

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  created_at: string
}

export interface UserWithAssignments {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  created_at: string
  assignment_status: "assigned" | "unassigned"
  assignments: Array<{
    location_id: string
    location_name: string
    assigned_at: string
  }>
}

export async function createLocation(locationData: CreateLocationData) {
  try {
    // Generate slug if not provided
    let slug = locationData.slug
    if (!slug) {
      slug = await generateSlugFromName(locationData.name)
    }

    // Validate slug format
    if (!(await isValidSlug(slug))) {
      return { error: "Invalid slug format. Use lowercase letters, numbers, and hyphens only." }
    }

    // Check if slug already exists
    const { data: existingLocation } = await supabaseAdmin.from("locations").select("id").eq("slug", slug).single()

    if (existingLocation) {
      return { error: "A location with this slug already exists." }
    }

    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .insert({
        name: locationData.name,
        address: locationData.address,
        city: locationData.city,
        state: locationData.state,
        zip_code: locationData.zipCode,
        phone: locationData.phone,
        email: locationData.email,
        slug: slug,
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
    return { error: "An unexpected error occurred" }
  }
}

export async function getAllLocations() {
  try {
    const { data: locations, error } = await supabaseAdmin
      .from("locations")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      return { error: error.message }
    }

    return { success: true, locations }
  } catch (error) {
    console.error("Error fetching locations:", error)
    return { error: "Failed to fetch locations" }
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
    return { error: "Location not found" }
  }
}

export async function updateLocation(locationData: UpdateLocationData) {
  try {
    const { id, slug, ...updateData } = locationData

    // Validate slug if provided
    if (slug && !(await isValidSlug(slug))) {
      return { error: "Invalid slug format. Use lowercase letters, numbers, and hyphens only." }
    }

    // Check if slug already exists (excluding current location)
    if (slug) {
      const { data: existingLocation } = await supabaseAdmin
        .from("locations")
        .select("id")
        .eq("slug", slug)
        .neq("id", id)
        .single()

      if (existingLocation) {
        return { error: "A location with this slug already exists." }
      }
    }

    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .update({ ...updateData, slug })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error updating location:", error)
    return { error: "An unexpected error occurred" }
  }
}

export async function deactivateLocation(locationId: string) {
  try {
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
    return { error: "An unexpected error occurred" }
  }
}

export async function getLocationTreatments(locationId: string) {
  try {
    const { data: locationTreatments, error } = await supabaseAdmin
      .from("location_treatments")
      .select(`
        id,
        treatment_id,
        price_adjustment,
        is_available,
        treatments:treatment_id (
          id,
          name,
          description,
          base_price,
          duration,
          category
        )
      `)
      .eq("location_id", locationId)
      .order("treatments(name)")

    if (error) {
      return { error: error.message }
    }

    const treatments =
      locationTreatments?.map((lt) => ({
        ...lt,
        treatment: lt.treatments,
        final_price: (lt.treatments?.base_price || 0) + (lt.price_adjustment || 0),
      })) || []

    return { success: true, treatments }
  } catch (error) {
    console.error("Error fetching location treatments:", error)
    return { error: "Failed to fetch location treatments" }
  }
}

export async function getLocationAddons(locationId: string) {
  try {
    const { data: locationAddons, error } = await supabaseAdmin
      .from("location_addons")
      .select(`
        id,
        addon_id,
        price_adjustment,
        is_available,
        treatment_addons:addon_id (
          id,
          name,
          description,
          base_price,
          category
        )
      `)
      .eq("location_id", locationId)
      .order("treatment_addons(name)")

    if (error) {
      return { error: error.message }
    }

    const addons =
      locationAddons?.map((la) => ({
        ...la,
        addon: la.treatment_addons,
        final_price: (la.treatment_addons?.base_price || 0) + (la.price_adjustment || 0),
      })) || []

    return { success: true, addons }
  } catch (error) {
    console.error("Error fetching location addons:", error)
    return { error: "Failed to fetch location addons" }
  }
}

export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  data: { price_adjustment: number; is_available: boolean },
) {
  try {
    const { error } = await supabaseAdmin.from("location_treatments").upsert(
      {
        location_id: locationId,
        treatment_id: treatmentId,
        price_adjustment: data.price_adjustment,
        is_available: data.is_available,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "location_id,treatment_id",
      },
    )

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error updating location treatment:", error)
    return { error: "Failed to update location treatment" }
  }
}

export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  data: { price_adjustment: number; is_available: boolean },
) {
  try {
    const { error } = await supabaseAdmin.from("location_addons").upsert(
      {
        location_id: locationId,
        addon_id: addonId,
        price_adjustment: data.price_adjustment,
        is_available: data.is_available,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "location_id,addon_id",
      },
    )

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error updating location addon:", error)
    return { error: "Failed to update location addon" }
  }
}

export async function copyLocationTreatments(fromLocationId: string, toLocationId: string, priceAdjustment = 0) {
  try {
    // Get treatments from source location
    const { data: sourceTreatments, error: sourceError } = await supabaseAdmin
      .from("location_treatments")
      .select("treatment_id, price_adjustment, is_available")
      .eq("location_id", fromLocationId)

    if (sourceError) {
      return { error: sourceError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { error: "No treatments found in source location" }
    }

    // Prepare treatments for destination location
    const treatmentsToInsert = sourceTreatments.map((st) => ({
      location_id: toLocationId,
      treatment_id: st.treatment_id,
      price_adjustment: st.price_adjustment + priceAdjustment,
      is_available: st.is_available,
    }))

    // Insert treatments (upsert to handle duplicates)
    const { error: insertError } = await supabaseAdmin.from("location_treatments").upsert(treatmentsToInsert, {
      onConflict: "location_id,treatment_id",
    })

    if (insertError) {
      return { error: insertError.message }
    }

    // Get addons from source location
    const { data: sourceAddons, error: addonError } = await supabaseAdmin
      .from("location_addons")
      .select("addon_id, price_adjustment, is_available")
      .eq("location_id", fromLocationId)

    if (addonError) {
      console.warn("Error copying addons:", addonError.message)
    } else if (sourceAddons && sourceAddons.length > 0) {
      // Prepare addons for destination location
      const addonsToInsert = sourceAddons.map((sa) => ({
        location_id: toLocationId,
        addon_id: sa.addon_id,
        price_adjustment: sa.price_adjustment + priceAdjustment,
        is_available: sa.is_available,
      }))

      // Insert addons
      await supabaseAdmin.from("location_addons").upsert(addonsToInsert, {
        onConflict: "location_id,addon_id",
      })
    }

    return { success: true, copiedCount: sourceTreatments.length }
  } catch (error) {
    console.error("Error copying location treatments:", error)
    return { error: "Failed to copy location treatments" }
  }
}

export async function getAvailableLocationTreatments(locationSlug: string) {
  try {
    const { data: location, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("id")
      .eq("slug", locationSlug)
      .eq("is_active", true)
      .single()

    if (locationError || !location) {
      return { error: "Location not found" }
    }

    const { data: locationTreatments, error } = await supabaseAdmin
      .from("location_treatments")
      .select(`
        id,
        treatment_id,
        price_adjustment,
        treatments:treatment_id (
          id,
          name,
          description,
          base_price,
          duration,
          category
        )
      `)
      .eq("location_id", location.id)
      .eq("is_available", true)
      .order("treatments(category), treatments(name)")

    if (error) {
      return { error: error.message }
    }

    const treatments =
      locationTreatments?.map((lt) => ({
        id: lt.treatments?.id,
        name: lt.treatments?.name,
        description: lt.treatments?.description,
        base_price: lt.treatments?.base_price,
        price_adjustment: lt.price_adjustment,
        final_price: (lt.treatments?.base_price || 0) + (lt.price_adjustment || 0),
        duration: lt.treatments?.duration,
        category: lt.treatments?.category,
      })) || []

    return { success: true, treatments }
  } catch (error) {
    console.error("Error fetching available location treatments:", error)
    return { error: "Failed to fetch treatments" }
  }
}

export async function getAvailableLocationAddons(locationSlug: string) {
  try {
    const { data: location, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("id")
      .eq("slug", locationSlug)
      .eq("is_active", true)
      .single()

    if (locationError || !location) {
      return { error: "Location not found" }
    }

    const { data: locationAddons, error } = await supabaseAdmin
      .from("location_addons")
      .select(`
        id,
        addon_id,
        price_adjustment,
        treatment_addons:addon_id (
          id,
          name,
          description,
          base_price,
          category
        )
      `)
      .eq("location_id", location.id)
      .eq("is_available", true)
      .order("treatment_addons(category), treatment_addons(name)")

    if (error) {
      return { error: error.message }
    }

    const addons =
      locationAddons?.map((la) => ({
        id: la.treatment_addons?.id,
        name: la.treatment_addons?.name,
        description: la.treatment_addons?.description,
        base_price: la.treatment_addons?.base_price,
        price_adjustment: la.price_adjustment,
        final_price: (la.treatment_addons?.base_price || 0) + (la.price_adjustment || 0),
        category: la.treatment_addons?.category,
      })) || []

    return { success: true, addons }
  } catch (error) {
    console.error("Error fetching available location addons:", error)
    return { error: "Failed to fetch addons" }
  }
}

export async function generateSlugFromName(name: string): Promise<string> {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with single
    .replace(/^-|-$/g, "") // Remove leading/trailing hyphens
}

export async function isValidSlug(slug: string): Promise<boolean> {
  return /^[a-z0-9-]+$/.test(slug) && !slug.startsWith("-") && !slug.endsWith("-")
}

export async function getLocationFormAnalytics(locationId: string, days = 30) {
  try {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const { data: analytics, error } = await supabaseAdmin
      .from("form_analytics")
      .select(`
        id,
        treatment_id,
        addon_id,
        action_type,
        base_price,
        adjusted_price,
        timestamp,
        treatments:treatment_id (name, category),
        treatment_addons:addon_id (name, category)
      `)
      .eq("location_id", locationId)
      .gte("timestamp", startDate.toISOString())
      .order("timestamp", { ascending: false })

    if (error) {
      return { error: error.message }
    }

    return { success: true, analytics }
  } catch (error) {
    console.error("Error fetching location form analytics:", error)
    return { error: "Failed to fetch analytics" }
  }
}

// User and location assignment functions
export async function getAllUsersWithAssignments() {
  try {
    // Get all users
    const { data: users, error: usersError } = await supabaseAdmin
      .from("user_profiles")
      .select(`
        id,
        email,
        first_name,
        last_name,
        role,
        is_active,
        created_at
      `)
      .order("created_at", { ascending: false })

    if (usersError) {
      return { error: usersError.message }
    }

    // Get all locations
    const { data: locations, error: locationsError } = await supabaseAdmin
      .from("locations")
      .select("id, name, city, state")
      .eq("is_active", true)
      .order("name")

    if (locationsError) {
      return { error: locationsError.message }
    }

    // Get all user location assignments
    const { data: assignments, error: assignmentsError } = await supabaseAdmin.from("user_locations").select(`
        user_id,
        location_id,
        assigned_at,
        locations!inner (
          id,
          name,
          city,
          state
        )
      `)

    if (assignmentsError) {
      return { error: assignmentsError.message }
    }

    // Transform the data to match the expected format
    const usersWithAssignments: UserWithAssignments[] =
      users?.map((user) => {
        const userAssignments = assignments?.filter((a) => a.user_id === user.id) || []

        return {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          role: user.role,
          is_active: user.is_active,
          created_at: user.created_at,
          assignment_status: userAssignments.length > 0 ? "assigned" : "unassigned",
          assignments: userAssignments.map((a) => ({
            location_id: a.location_id,
            location_name: a.locations.name,
            assigned_at: a.assigned_at,
          })),
        }
      }) || []

    return { success: true, users: usersWithAssignments, locations: locations || [] }
  } catch (error) {
    console.error("Error fetching users with assignments:", error)
    return { error: "Failed to fetch users" }
  }
}

export async function assignUserToLocation(userId: string, locationId: string) {
  try {
    const { error } = await supabaseAdmin.from("user_locations").upsert(
      {
        user_id: userId,
        location_id: locationId,
        assigned_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id,location_id",
      },
    )

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error assigning user to location:", error)
    return { error: "Failed to assign user to location" }
  }
}

export async function removeUserFromLocation(userId: string, locationId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("user_locations")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error removing user from location:", error)
    return { error: "Failed to remove user from location" }
  }
}

export async function getLocationStaff(locationId: string) {
  try {
    const { data: staff, error } = await supabaseAdmin
      .from("user_locations")
      .select(`
        user_id,
        assigned_at,
        user_profiles (
          id,
          email,
          first_name,
          last_name,
          role,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .order("assigned_at", { ascending: false })

    if (error) {
      return { error: error.message }
    }

    const staffMembers: StaffMember[] =
      staff?.map((s) => ({
        user_id: s.user_profiles?.id || "",
        first_name: s.user_profiles?.first_name || "",
        last_name: s.user_profiles?.last_name || "",
        email: s.user_profiles?.email || "",
        role: s.user_profiles?.role || "",
        is_active: s.user_profiles?.is_active || false,
        assigned_at: s.assigned_at,
      })) || []

    return { success: true, staff: staffMembers }
  } catch (error) {
    console.error("Error fetching location staff:", error)
    return { error: "Failed to fetch location staff" }
  }
}

export async function getUnassignedUsers() {
  try {
    // Get all users who are aestheticians or consultants and not assigned to any location
    const { data: users, error } = await supabaseAdmin
      .from("user_profiles")
      .select(`
        id,
        email,
        first_name,
        last_name,
        role,
        is_active
      `)
      .eq("is_active", true)
      .in("role", ["aesthetician", "consultant"])
      .order("first_name")

    if (error) {
      return { error: error.message }
    }

    // Get all user assignments
    const { data: assignments, error: assignmentsError } = await supabaseAdmin.from("user_locations").select("user_id")

    if (assignmentsError) {
      return { error: assignmentsError.message }
    }

    const assignedUserIds = new Set(assignments?.map((a) => a.user_id) || [])
    const unassignedUsers = users?.filter((user) => !assignedUserIds.has(user.id)) || []

    return { success: true, users: unassignedUsers }
  } catch (error) {
    console.error("Error fetching unassigned users:", error)
    return { error: "Failed to fetch unassigned users" }
  }
}

export async function debugLocationStaff(locationId: string) {
  try {
    // Get location info
    const { data: location, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("id, name, slug")
      .eq("id", locationId)
      .single()

    if (locationError) {
      return { error: `Location error: ${locationError.message}` }
    }

    // Get all user_locations for this location
    const { data: assignments, error: assignmentsError } = await supabaseAdmin
      .from("user_locations")
      .select("*")
      .eq("location_id", locationId)

    if (assignmentsError) {
      return { error: `User locations error: ${assignmentsError.message}` }
    }

    // Get test query with join
    const { data: testQuery, error: testError } = await supabaseAdmin
      .from("user_locations")
      .select(`
        user_id,
        assigned_at,
        user_profiles (
          id,
          email,
          first_name,
          last_name,
          role,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (testError) {
      return { error: `Test query error: ${testError.message}` }
    }

    // Alternative query
    const { data: altQuery, error: altError } = await supabaseAdmin
      .from("user_profiles")
      .select(`
        id,
        email,
        first_name,
        last_name,
        role,
        is_active,
        user_locations!inner (
          location_id,
          assigned_at
        )
      `)
      .eq("user_locations.location_id", locationId)

    if (altError) {
      console.warn("Alt query error:", altError.message)
    }

    return {
      success: true,
      debug: {
        location,
        assignments,
        testQuery,
        altQuery,
        assignmentCount: assignments?.length || 0,
        testQueryCount: testQuery?.length || 0,
      },
    }
  } catch (error) {
    console.error("Error debugging location staff:", error)
    return { error: "Debug failed" }
  }
}
