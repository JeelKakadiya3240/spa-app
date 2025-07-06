"use server"

import { createClient } from "@supabase/supabase-js"

// Debug logging function
function debugLog(message: string, data?: any) {
  console.log(`🔍 [LOCATIONS DEBUG] ${message}`, data ? JSON.stringify(data, null, 2) : "")
}

// Environment variable checks
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

debugLog("Environment Variables Check", {
  hasSupabaseUrl: !!SUPABASE_URL,
  hasAnonKey: !!SUPABASE_ANON_KEY,
  hasServiceKey: !!SUPABASE_SERVICE_KEY,
  supabaseUrlLength: SUPABASE_URL?.length || 0,
  anonKeyLength: SUPABASE_ANON_KEY?.length || 0,
  serviceKeyLength: SUPABASE_SERVICE_KEY?.length || 0,
})

if (!SUPABASE_URL) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL is not set")
}
if (!SUPABASE_ANON_KEY) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_ANON_KEY is not set")
}
if (!SUPABASE_SERVICE_KEY) {
  console.error("❌ SUPABASE_SERVICE_ROLE_KEY is not set")
}

const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!)

export interface Location {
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

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  price_adjustment: number
  created_at: string
  updated_at: string
  treatments?: {
    id: string
    name: string
    description: string
    base_price: number
    duration: number
    treatment_categories: string
    category?: {
      id: string
      name: string
      color: string
      icon: string | null
    }
  }
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_available: boolean
  price_adjustment: number
  created_at: string
  updated_at: string
  treatment_addons?: {
    id: string
    name: string
    description: string
    base_price: number
    duration: number
    treatment_categories: string
    category?: {
      id: string
      name: string
      color: string
      icon: string | null
    }
  }
}

export interface UserLocationAssignment {
  id: string
  user_id: string
  location_id: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface StaffMember {
  id: string
  user_id: string
  email: string
  first_name: string
  last_name: string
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
}

// Get all locations
export async function getAllLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  debugLog("getAllLocations called")

  try {
    // Test basic connection first
    debugLog("Testing Supabase connection...")

    const { data: testData, error: testError } = await supabase
      .from("locations")
      .select("count", { count: "exact", head: true })

    if (testError) {
      debugLog("Connection test failed", testError)
      return {
        success: false,
        error: `Connection test failed: ${testError.message}`,
      }
    }

    debugLog("Connection test successful", { count: testData })

    // Now try to fetch actual data
    debugLog("Fetching locations data...")

    const { data, error } = await supabase.from("locations").select("*").order("name")

    debugLog("Query executed", {
      hasError: !!error,
      dataLength: data?.length || 0,
      errorDetails: error,
    })

    if (error) {
      debugLog("Query error", error)
      console.error("❌ Error fetching locations:", error)
      return {
        success: false,
        error: `Database query failed: ${error.message}`,
      }
    }

    debugLog("Query successful", {
      locationsCount: data?.length || 0,
      sampleLocation: data?.[0] || null,
    })

    return { success: true, locations: data || [] }
  } catch (error) {
    debugLog("Unexpected error", error)
    console.error("❌ Unexpected error in getAllLocations:", error)
    return {
      success: false,
      error: `Unexpected error: ${error instanceof Error ? error.message : "Unknown error"}`,
    }
  }
}

// Get active locations only
export async function getActiveLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  debugLog("getActiveLocations called")

  try {
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      debugLog("getActiveLocations error", error)
      console.error("Error fetching active locations:", error)
      return { success: false, error: error.message }
    }

    debugLog("getActiveLocations success", { count: data?.length || 0 })
    return { success: true, locations: data || [] }
  } catch (error) {
    debugLog("getActiveLocations unexpected error", error)
    console.error("Error in getActiveLocations:", error)
    return { success: false, error: "Failed to fetch active locations" }
  }
}

// Get location by ID
export async function getLocationById(locationId: string): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  debugLog("getLocationById called", { locationId })

  try {
    const { data, error } = await supabase.from("locations").select("*").eq("id", locationId).single()

    if (error) {
      if (error.code === "PGRST116") {
        debugLog("Location not found", { locationId })
        return { success: false, error: "Location not found" }
      }
      debugLog("getLocationById error", error)
      console.error("Error fetching location:", error)
      return { success: false, error: error.message }
    }

    debugLog("getLocationById success", { locationId, found: !!data })
    return { success: true, location: data }
  } catch (error) {
    debugLog("getLocationById unexpected error", error)
    console.error("Error in getLocationById:", error)
    return { success: false, error: "Failed to fetch location" }
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  debugLog("getLocationBySlug called", { slug })

  try {
    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

    if (error) {
      if (error.code === "PGRST116") {
        debugLog("Location not found by slug", { slug })
        return { success: false, error: "Location not found" }
      }
      debugLog("getLocationBySlug error", error)
      console.error("Error fetching location by slug:", error)
      return { success: false, error: error.message }
    }

    debugLog("getLocationBySlug success", { slug, found: !!data })
    return { success: true, location: data }
  } catch (error) {
    debugLog("getLocationBySlug unexpected error", error)
    console.error("Error in getLocationBySlug:", error)
    return { success: false, error: "Failed to fetch location" }
  }
}

// Get available treatments for a location
export async function getAvailableLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: LocationTreatment[]
  error?: string
}> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments(
          *,
          category:treatment_categories(*)
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)
      .order("treatments.name")

    if (error) {
      console.error("Error fetching available location treatments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("Error in getAvailableLocationTreatments:", error)
    return { success: false, error: "Failed to fetch available treatments" }
  }
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string): Promise<{
  success: boolean
  addons?: LocationAddon[]
  error?: string
}> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        treatment_addons(
          *,
          category:treatment_categories(*)
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)
      .order("treatment_addons.name")

    if (error) {
      console.error("Error fetching available location addons:", error)
      return { success: false, error: error.message }
    }

    return { success: true, addons: data || [] }
  } catch (error) {
    console.error("Error in getAvailableLocationAddons:", error)
    return { success: false, error: "Failed to fetch available addons" }
  }
}

// Get all treatments for a location (available and unavailable)
export async function getLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: LocationTreatment[]
  error?: string
}> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments(
          *,
          category:treatment_categories(*)
        )
      `)
      .eq("location_id", locationId)
      .order("treatments.name")

    if (error) {
      console.error("Error fetching location treatments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("Error in getLocationTreatments:", error)
    return { success: false, error: "Failed to fetch location treatments" }
  }
}

// Get all addons for a location (available and unavailable)
export async function getLocationAddons(locationId: string): Promise<{
  success: boolean
  addons?: LocationAddon[]
  error?: string
}> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        treatment_addons(
          *,
          category:treatment_categories(*)
        )
      `)
      .eq("location_id", locationId)
      .order("treatment_addons.name")

    if (error) {
      console.error("Error fetching location addons:", error)
      return { success: false, error: error.message }
    }

    return { success: true, addons: data || [] }
  } catch (error) {
    console.error("Error in getLocationAddons:", error)
    return { success: false, error: "Failed to fetch location addons" }
  }
}

// Update location treatment availability and pricing
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: {
    is_available?: boolean
    price_adjustment?: number
  },
): Promise<{
  success: boolean
  treatment?: LocationTreatment
  error?: string
}> {
  try {
    // First, try to find existing record
    const { data: existing } = await supabase
      .from("location_treatments")
      .select("id")
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)
      .single()

    let result
    if (existing) {
      // Update existing record
      result = await supabaseAdmin
        .from("location_treatments")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("location_id", locationId)
        .eq("treatment_id", treatmentId)
        .select(`
          *,
          treatments(
            *,
            category:treatment_categories(*)
          )
        `)
        .single()
    } else {
      // Create new record
      result = await supabaseAdmin
        .from("location_treatments")
        .insert({
          location_id: locationId,
          treatment_id: treatmentId,
          is_available: updates.is_available ?? false,
          price_adjustment: updates.price_adjustment ?? 0,
        })
        .select(`
          *,
          treatments(
            *,
            category:treatment_categories(*)
          )
        `)
        .single()
    }

    if (result.error) {
      console.error("Error updating location treatment:", result.error)
      return { success: false, error: result.error.message }
    }

    return { success: true, treatment: result.data }
  } catch (error) {
    console.error("Error in updateLocationTreatment:", error)
    return { success: false, error: "Failed to update location treatment" }
  }
}

// Update location addon availability and pricing
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: {
    is_available?: boolean
    price_adjustment?: number
  },
): Promise<{
  success: boolean
  addon?: LocationAddon
  error?: string
}> {
  try {
    // First, try to find existing record
    const { data: existing } = await supabase
      .from("location_addons")
      .select("id")
      .eq("location_id", locationId)
      .eq("addon_id", addonId)
      .single()

    let result
    if (existing) {
      // Update existing record
      result = await supabaseAdmin
        .from("location_addons")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("location_id", locationId)
        .eq("addon_id", addonId)
        .select(`
          *,
          treatment_addons(
            *,
            category:treatment_categories(*)
          )
        `)
        .single()
    } else {
      // Create new record
      result = await supabaseAdmin
        .from("location_addons")
        .insert({
          location_id: locationId,
          addon_id: addonId,
          is_available: updates.is_available ?? false,
          price_adjustment: updates.price_adjustment ?? 0,
        })
        .select(`
          *,
          treatment_addons(
            *,
            category:treatment_categories(*)
          )
        `)
        .single()
    }

    if (result.error) {
      console.error("Error updating location addon:", result.error)
      return { success: false, error: result.error.message }
    }

    return { success: true, addon: result.data }
  } catch (error) {
    console.error("Error in updateLocationAddon:", error)
    return { success: false, error: "Failed to update location addon" }
  }
}

// Copy treatments from one location to another
export async function copyTreatmentsToLocation(
  sourceLocationId: string,
  targetLocationId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    // Get treatments from source location
    const sourceTreatmentsResult = await getLocationTreatments(sourceLocationId)
    if (!sourceTreatmentsResult.success) {
      return { success: false, error: sourceTreatmentsResult.error }
    }

    const sourceAddonsResult = await getLocationAddons(sourceLocationId)
    if (!sourceAddonsResult.success) {
      return { success: false, error: sourceAddonsResult.error }
    }

    // Copy each treatment to target location
    for (const treatment of sourceTreatmentsResult.treatments || []) {
      const { error } = await supabaseAdmin.from("location_treatments").upsert({
        location_id: targetLocationId,
        treatment_id: treatment.treatment_id,
        is_available: treatment.is_available,
        price_adjustment: treatment.price_adjustment,
      })

      if (error) {
        console.error(`Error copying treatment ${treatment.treatment_id}:`, error)
        return { success: false, error: error.message }
      }
    }

    // Copy each addon to target location
    for (const addon of sourceAddonsResult.addons || []) {
      const { error } = await supabaseAdmin.from("location_addons").upsert({
        location_id: targetLocationId,
        addon_id: addon.addon_id,
        is_available: addon.is_available,
        price_adjustment: addon.price_adjustment,
      })

      if (error) {
        console.error(`Error copying addon ${addon.addon_id}:`, error)
        return { success: false, error: error.message }
      }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in copyTreatmentsToLocation:", error)
    return { success: false, error: "Failed to copy treatments" }
  }
}

// Create new location
export async function createLocation(locationData: Omit<Location, "id" | "created_at" | "updated_at">): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    const { data, error } = await supabaseAdmin.from("locations").insert([locationData]).select().single()

    if (error) {
      console.error("Error creating location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in createLocation:", error)
    return { success: false, error: "Failed to create location" }
  }
}

// Update location
export async function updateLocation(
  locationId: string,
  locationData: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    const { data, error } = await supabaseAdmin
      .from("locations")
      .update({
        ...locationData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationId)
      .select()
      .single()

    if (error) {
      console.error("Error updating location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in updateLocation:", error)
    return { success: false, error: "Failed to update location" }
  }
}

// Delete location (soft delete)
export async function deleteLocation(locationId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const { error } = await supabaseAdmin
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationId)

    if (error) {
      console.error("Error deleting location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in deleteLocation:", error)
    return { success: false, error: "Failed to delete location" }
  }
}

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<{
  success: boolean
  users?: Array<{
    id: string
    email: string
    full_name: string
    role: string
    is_active: boolean
    locations: Array<{
      location_id: string
      location_name: string
      assignment_role: string
      is_active: boolean
    }>
  }>
  error?: string
}> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        id,
        email,
        first_name,
        last_name,
        role,
        is_active,
        user_location_assignments(
          location_id,
          assigned_at,
          locations(name)
        )
      `)
      .order("first_name")

    if (error) {
      console.error("Error fetching users with assignments:", error)
      return { success: false, error: error.message }
    }

    const users = (data || []).map((user) => ({
      id: user.id,
      email: user.email,
      full_name: `${user.first_name} ${user.last_name}`,
      role: user.role,
      is_active: user.is_active,
      locations: (user.user_location_assignments || []).map((assignment: any) => ({
        location_id: assignment.location_id,
        location_name: assignment.locations?.name || "Unknown",
        assignment_role: user.role,
        is_active: true,
      })),
    }))

    return { success: true, users }
  } catch (error) {
    console.error("Error in getAllUsersWithAssignments:", error)
    return { success: false, error: "Failed to fetch users with assignments" }
  }
}

// Get staff for a specific location
export async function getLocationStaff(locationId: string): Promise<{
  success: boolean
  staff?: StaffMember[]
  error?: string
}> {
  try {
    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        id,
        user_id,
        assigned_at,
        user_profiles!inner(
          email,
          first_name,
          last_name,
          role,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error fetching location staff:", error)
      return { success: false, error: error.message }
    }

    const staff = (data || []).map((assignment: any) => ({
      id: assignment.id,
      user_id: assignment.user_id,
      email: assignment.user_profiles?.email || "",
      first_name: assignment.user_profiles?.first_name || "",
      last_name: assignment.user_profiles?.last_name || "",
      role: assignment.user_profiles?.role || "",
      is_active: assignment.user_profiles?.is_active ?? true,
      assigned_at: assignment.assigned_at,
    }))

    return { success: true, staff }
  } catch (error) {
    console.error("Error in getLocationStaff:", error)
    return { success: false, error: "Failed to fetch location staff" }
  }
}

// Get users not assigned to any location
export async function getUnassignedUsers(): Promise<{
  success: boolean
  users?: UserProfile[]
  error?: string
}> {
  try {
    // Get all users who are aestheticians or consultants but not assigned to any location
    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        id,
        email,
        first_name,
        last_name,
        role,
        is_active
      `)
      .in("role", ["aesthetician", "consultant"])
      .eq("is_active", true)
      .not("id", "in", `(SELECT user_id FROM user_location_assignments)`)
      .order("first_name")

    if (error) {
      console.error("Error fetching unassigned users:", error)
      return { success: false, error: error.message }
    }

    return { success: true, users: data || [] }
  } catch (error) {
    console.error("Error in getUnassignedUsers:", error)
    return { success: false, error: "Failed to fetch unassigned users" }
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{
  success: boolean
  assignment?: UserLocationAssignment
  error?: string
}> {
  try {
    const { data, error } = await supabaseAdmin
      .from("user_location_assignments")
      .insert([
        {
          user_id: userId,
          location_id: locationId,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error assigning user to location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, assignment: data }
  } catch (error) {
    console.error("Error in assignUserToLocation:", error)
    return { success: false, error: "Failed to assign user to location" }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const { error } = await supabaseAdmin
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error removing user from location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in removeUserFromLocation:", error)
    return { success: false, error: "Failed to remove user from location" }
  }
}

// Debug function for location staff assignments
export async function debugLocationStaff(locationId: string): Promise<{
  success: boolean
  debug?: {
    location: Location | null
    assignments: any[]
    testQuery: any[]
    altQuery: any[]
  }
  error?: string
}> {
  try {
    const locationResult = await getLocationById(locationId)

    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("*")
      .eq("location_id", locationId)

    const { data: testQuery, error: testError } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles(*)
      `)
      .eq("location_id", locationId)

    const { data: altQuery, error: altError } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments!inner(*)
      `)
      .eq("user_location_assignments.location_id", locationId)

    return {
      success: true,
      debug: {
        location: locationResult.location || null,
        assignments: assignments || [],
        testQuery: testQuery || [],
        altQuery: altQuery || [],
      },
    }
  } catch (error) {
    console.error("Error in debugLocationStaff:", error)
    return { success: false, error: "Failed to debug location staff" }
  }
}
