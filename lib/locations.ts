import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'

export interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email?: string
  website?: string
  description?: string
  amenities?: string[]
  operating_hours?: {
    [key: string]: { open: string; close: string; closed?: boolean }
  }
  timezone?: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface CreateLocationData {
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email?: string
  website?: string
  description?: string
  amenities?: string[]
  operating_hours?: {
    [key: string]: { open: string; close: string; closed?: boolean }
  }
  timezone?: string
  is_active?: boolean
}

export interface UpdateLocationData {
  name?: string
  slug?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  website?: string
  description?: string
  amenities?: string[]
  operating_hours?: {
    [key: string]: { open: string; close: string; closed?: boolean }
  }
  timezone?: string
  is_active?: boolean
}

export interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  category?: {
    id: string
    name: string
    color: string
  }
  is_active: boolean
}

export interface TreatmentAddon {
  id: string
  name: string
  description?: string
  base_price: number
  category?: string
  is_active: boolean
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  price_adjustment: number
  price?: number | null
  duration_minutes?: number | null
  created_at?: string
  updated_at?: string
  treatment?: Treatment
  treatments?: Treatment
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_available: boolean
  price_adjustment: number
  treatment_addons?: TreatmentAddon
}

export interface LocationTreatmentUpdate {
  treatment_id: string
  is_active: boolean
  price_adjustment: number
  price: number | null
  duration_minutes: number | null
}

export interface LocationTreatmentPriceHistory {
  id: string
  location_treatment_id: string
  change_type: string
  old_price?: number
  new_price?: number
  old_price_adjustment?: number
  new_price_adjustment?: number
  old_duration_minutes?: number
  new_duration_minutes?: number
  reason?: string
  changed_at: string
  changed_by?: string
  user_profile?: {
    full_name: string
  }
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
}

export interface CopyTreatmentsSettings {
  copy_pricing: boolean
  copy_duration: boolean
  copy_status: boolean
  overwrite_existing: boolean
}

export interface CopyTreatmentsBetweenLocationsParams {
  from_location_id: string
  to_location_id: string
  copy_settings: CopyTreatmentsSettings
}

// Mock data for fallback
const mockLocations: Location[] = [
  {
    id: '1',
    name: 'Downtown Spa',
    slug: 'downtown-spa',
    address: '123 Main Street',
    city: 'New York',
    state: 'NY',
    zip_code: '10001',
    phone: '(555) 123-4567',
    email: 'downtown@jsospa.com',
    description: 'Our flagship location in the heart of downtown',
    amenities: ['Sauna', 'Steam Room', 'Relaxation Lounge', 'Parking'],
    operating_hours: {
      monday: { open: '09:00', close: '20:00' },
      tuesday: { open: '09:00', close: '20:00' },
      wednesday: { open: '09:00', close: '20:00' },
      thursday: { open: '09:00', close: '21:00' },
      friday: { open: '09:00', close: '21:00' },
      saturday: { open: '08:00', close: '18:00' },
      sunday: { open: '10:00', close: '17:00' }
    },
    timezone: 'America/New_York',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    name: 'Westside Wellness',
    slug: 'westside-wellness',
    address: '456 Oak Avenue',
    city: 'Los Angeles',
    state: 'CA',
    zip_code: '90210',
    phone: '(555) 234-5678',
    email: 'westside@jsospa.com',
    description: 'Modern wellness center on the west side',
    amenities: ['Yoga Studio', 'Meditation Room', 'Juice Bar', 'Valet Parking'],
    operating_hours: {
      monday: { open: '08:00', close: '19:00' },
      tuesday: { open: '08:00', close: '19:00' },
      wednesday: { open: '08:00', close: '19:00' },
      thursday: { open: '08:00', close: '20:00' },
      friday: { open: '08:00', close: '20:00' },
      saturday: { open: '09:00', close: '17:00' },
      sunday: { open: '10:00', close: '16:00' }
    },
    timezone: 'America/Los_Angeles',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '3',
    name: 'Suburban Serenity',
    slug: 'suburban-serenity',
    address: '789 Pine Road',
    city: 'Chicago',
    state: 'IL',
    zip_code: '60601',
    phone: '(555) 345-6789',
    email: 'suburban@jsospa.com',
    description: 'Peaceful retreat in the suburbs',
    amenities: ['Garden Terrace', 'Hot Tub', 'Quiet Zones', 'Free Parking'],
    operating_hours: {
      monday: { open: '10:00', close: '18:00' },
      tuesday: { open: '10:00', close: '18:00' },
      wednesday: { open: '10:00', close: '18:00' },
      thursday: { open: '10:00', close: '19:00' },
      friday: { open: '10:00', close: '19:00' },
      saturday: { open: '09:00', close: '17:00' },
      sunday: { closed: true, open: '', close: '' }
    },
    timezone: 'America/Chicago',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
]

// Get all locations
export async function getLocations(): Promise<{
  success: boolean
  locations?: Location[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getLocations called')

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Locations database unavailable, using fallback:', connectionTest.error)
      return {
        success: true,
        locations: mockLocations,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .order('name')

    if (error) {
      console.error('❌ Database error fetching locations:', error)
      return {
        success: true,
        locations: mockLocations,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Locations fetched from database:', data?.length)
    return {
      success: true,
      locations: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getLocations:', error)
    return {
      success: true,
      locations: mockLocations,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get all locations (alias for compatibility)
export async function getAllLocations(): Promise<{
  success: boolean
  locations?: Location[]
  source: 'database' | 'mock'
  error?: string
}> {
  return getLocations()
}

// Get active locations only
export async function getActiveLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getActiveLocations called")

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Active locations database unavailable, using fallback:', connectionTest.error)
      return { 
        success: true, 
        locations: mockLocations.filter(l => l.is_active) 
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching active locations:", error)
      return { 
        success: true, 
        locations: mockLocations.filter(l => l.is_active),
        error: error.message 
      }
    }

    console.log("✅ [DEBUG] Active locations fetched successfully:", data?.length)
    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getActiveLocations:", error)
    return {
      success: true,
      locations: mockLocations.filter(l => l.is_active),
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get all active locations (alias)
export async function getAllActiveLocations() {
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: true,
        locations: mockLocations.filter(l => l.is_active),
        error: connectionTest.error,
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching locations:", error)
      return {
        success: false,
        error: error.message,
        locations: [],
      }
    }

    return {
      success: true,
      locations: data || [],
      error: null,
    }
  } catch (error) {
    console.error("Unexpected error fetching locations:", error)
    return {
      success: false,
      error: "An unexpected error occurred",
      locations: [],
    }
  }
}

// Get location by ID
export async function getLocationById(id: string): Promise<{
  success: boolean
  location?: Location
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getLocationById called with:', id)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const mockLocation = mockLocations.find(l => l.id === id)
      return {
        success: !!mockLocation,
        location: mockLocation,
        source: 'mock',
        error: mockLocation ? undefined : 'Location not found in mock data'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('❌ Database error fetching location:', error)
      const mockLocation = mockLocations.find(l => l.id === id)
      return {
        success: !!mockLocation,
        location: mockLocation,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Location fetched from database')
    return {
      success: true,
      location: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getLocationById:', error)
    const mockLocation = mockLocations.find(l => l.id === id)
    return {
      success: !!mockLocation,
      location: mockLocation,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string) {
  try {
    console.log('🔍 [DEBUG] getLocationBySlug called with:', slug)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const mockLocation = mockLocations.find(l => l.slug === slug || l.id === slug)
      return { 
        success: !!mockLocation, 
        location: mockLocation, 
        error: mockLocation ? null : "Location not found" 
      }
    }

    const supabase = createServiceRoleClient()
    
    // First try to find by slug
    let { data: location, error } = await supabase
      .from("locations")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .single()

    // If no slug match, try to find by ID (for backward compatibility)
    if (error && error.code === "PGRST116") {
      const { data: locationById, error: idError } = await supabase
        .from("locations")
        .select("*")
        .eq("id", slug)
        .eq("is_active", true)
        .single()

      if (idError) {
        console.error('❌ Location not found by slug or ID:', slug)
        return { success: false, error: "Location not found", location: null }
      }

      location = locationById
    } else if (error) {
      console.error('❌ Database error fetching location by slug:', error)
      return { success: false, error: error.message, location: null }
    }

    console.log('✅ [DEBUG] Location found by slug:', location?.name)
    return { success: true, location, error: null }
  } catch (error) {
    console.error("❌ Error fetching location by slug:", error)
    return { success: false, error: "Failed to fetch location", location: null }
  }
}

// Create location
export async function createLocation(locationData: CreateLocationData): Promise<{
  success: boolean
  location?: Location
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] createLocation called with:', locationData.name)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      // Create mock location
      const mockLocation: Location = {
        id: `mock-${Date.now()}`,
        ...locationData,
        is_active: locationData.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      
      return {
        success: true,
        location: mockLocation,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('locations')
      .insert({
        ...locationData,
        is_active: locationData.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error('❌ Database error creating location:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Location created in database')
    return {
      success: true,
      location: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in createLocation:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update location
export async function updateLocation(
  id: string,
  updates: UpdateLocationData,
): Promise<{
  success: boolean
  location?: Location
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] updateLocation called with:', { id, updates })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'mock',
        error: 'Cannot update location: database not available'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('locations')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('❌ Database error updating location:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Location updated in database')
    return {
      success: true,
      location: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in updateLocation:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Delete location (soft delete)
export async function deleteLocation(id: string): Promise<{
  success: boolean
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] deleteLocation called with:', id)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'mock',
        error: 'Cannot delete location: database not available'
      }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from('locations')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (error) {
      console.error('❌ Database error deleting location:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Location deleted from database')
    return {
      success: true,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in deleteLocation:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Search locations
export async function searchLocations(query: string): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] searchLocations called with:", query)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const filteredLocations = mockLocations.filter(location =>
        location.name.toLowerCase().includes(query.toLowerCase()) ||
        location.address?.toLowerCase().includes(query.toLowerCase()) ||
        location.email?.toLowerCase().includes(query.toLowerCase())
      )
      return { success: true, locations: filteredLocations }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .or(`name.ilike.%${query}%,address.ilike.%${query}%,email.ilike.%${query}%`)
      .order("name")

    if (error) {
      console.error("❌ [DEBUG] Error searching locations:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Locations searched successfully:", data?.length)
    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in searchLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get locations by state
export async function getLocationsByState(state: string): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationsByState called with:", state)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const filteredLocations = mockLocations.filter(l => l.state === state)
      return { success: true, locations: filteredLocations }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .eq("state", state)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching locations by state:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Locations by state fetched successfully:", data?.length)
    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationsByState:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location statistics
export async function getLocationStats(): Promise<{
  total: number
  active: number
  inactive: number
  byState: Record<string, number>
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called")

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const total = mockLocations.length
      const active = mockLocations.filter(l => l.is_active).length
      const inactive = total - active
      const byState: Record<string, number> = {}
      mockLocations.forEach(l => {
        byState[l.state] = (byState[l.state] || 0) + 1
      })
      return { total, active, inactive, byState }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.from("locations").select("state, is_active")

    if (error) {
      console.error("❌ [DEBUG] Error fetching location stats:", error)
      return { total: 0, active: 0, inactive: 0, byState: {} }
    }

    const total = data?.length || 0
    const active = data?.filter((location) => location.is_active).length || 0
    const inactive = total - active

    const byState: Record<string, number> = {}
    data?.forEach((location) => {
      if (location.state) {
        byState[location.state] = (byState[location.state] || 0) + 1
      }
    })

    const stats = { total, active, inactive, byState }
    console.log("✅ [DEBUG] Location stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return { total: 0, active: 0, inactive: 0, byState: {} }
  }
}

// Get all location stats (alias)
export async function getAllLocationStats() {
  return getLocationStats()
}

// Check if slug is available
export async function isSlugAvailable(
  slug: string,
  excludeId?: string,
): Promise<{
  success: boolean
  available?: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] isSlugAvailable called with:", { slug, excludeId })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      // For mock data, just check if slug exists
      const exists = mockLocations.some(l => l.slug === slug && l.id !== excludeId)
      return { success: true, available: !exists }
    }

    const supabase = createServiceRoleClient()
    let query = supabase.from("locations").select("id").eq("slug", slug)

    if (excludeId) {
      query = query.neq("id", excludeId)
    }

    const { data, error } = await query

    if (error) {
      console.error("❌ [DEBUG] Error checking slug availability:", error)
      return { success: false, error: error.message }
    }

    const available = !data || data.length === 0
    console.log("✅ [DEBUG] Slug availability checked:", available)
    return { success: true, available }
  } catch (error) {
    console.error("❌ [DEBUG] Error in isSlugAvailable:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location treatments with proper refresh
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Location treatments database unavailable')
      return []
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatment:treatments(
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
          )
        )
      `)
      .eq("location_id", locationId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return []
    }

    console.log("✅ [DEBUG] Location treatments fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatments:", error)
    return []
  }
}

// Get available location treatments (alias)
export async function getAvailableLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  return getLocationTreatments(locationId)
}

// Get available treatments for a location
export async function getAvailableTreatments(locationId: string): Promise<Treatment[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called with:", locationId)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Available treatments database unavailable')
      return []
    }

    const supabase = createServiceRoleClient()
    
    // Get all treatments that are NOT already configured for this location
    const { data: existingTreatments } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)

    const existingTreatmentIds = existingTreatments?.map((lt) => lt.treatment_id) || []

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
        )
      `)
      .eq("is_active", true)

    if (existingTreatmentIds.length > 0) {
      query = query.not("id", "in", `(${existingTreatmentIds.join(",")})`)
    }

    const { data, error } = await query.order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching available treatments:", error)
      return []
    }

    console.log("✅ [DEBUG] Available treatments fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableTreatments:", error)
    return []
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<LocationAddon[]> {
  try {
    console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Location addons database unavailable')
      return []
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        treatment_addons(
          id,
          name,
          description,
          base_price,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return []
    }

    console.log("✅ [DEBUG] Location addons fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationAddons:", error)
    return []
  }
}

// Get available location addons (alias)
export async function getAvailableLocationAddons(locationId: string): Promise<LocationAddon[]> {
  return getLocationAddons(locationId)
}

// ENHANCED: Update location treatments with comprehensive debugging and error handling
export async function updateLocationTreatments(
  locationId: string,
  updates: LocationTreatmentUpdate[],
): Promise<{ success: boolean; error?: string; details?: any }> {
  console.log("🚀 [SAVE DEBUG] === Starting updateLocationTreatments ===")
  console.log("🚀 [SAVE DEBUG] LocationId:", locationId)
  console.log("🚀 [SAVE DEBUG] Updates count:", updates.length)
  console.log("🚀 [SAVE DEBUG] Updates data:", JSON.stringify(updates, null, 2))

  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.error("❌ [SAVE DEBUG] Database connection failed:", connectionTest.error)
      return { 
        success: false, 
        error: 'Cannot update location treatments: database not available',
        details: { connectionError: connectionTest.error }
      }
    }
    console.log("✅ [SAVE DEBUG] Database connection OK")

    const supabase = createServiceRoleClient()
    const timestamp = new Date().toISOString()
    
    // First, let's see what currently exists in the database
    console.log("🔍 [SAVE DEBUG] Checking existing records...")
    const { data: existingRecords, error: existingError } = await supabase
      .from("location_treatments")
      .select("*")
      .eq("location_id", locationId)

    if (existingError) {
      console.error("❌ [SAVE DEBUG] Error fetching existing records:", existingError)
    } else {
      console.log("📊 [SAVE DEBUG] Existing records:", existingRecords?.length || 0)
      console.log("📊 [SAVE DEBUG] Existing data:", JSON.stringify(existingRecords, null, 2))
    }
    
    // Prepare upsert data
    const upsertData = updates.map(update => ({
      location_id: locationId,
      treatment_id: update.treatment_id,
      is_active: update.is_active,
      price_adjustment: update.price_adjustment || 0,
      price: update.price,
      duration_minutes: update.duration_minutes,
      updated_at: timestamp,
      created_at: timestamp,
    }))

    console.log("🔄 [SAVE DEBUG] Prepared upsert data:", JSON.stringify(upsertData, null, 2))

    // Perform the upsert
    console.log("💾 [SAVE DEBUG] Performing upsert...")
    const { data, error, status, statusText } = await supabase
      .from("location_treatments")
      .upsert(upsertData, {
        onConflict: 'location_id,treatment_id',
        ignoreDuplicates: false
      })
      .select()

    console.log("📡 [SAVE DEBUG] Upsert response status:", status, statusText)
    console.log("📡 [SAVE DEBUG] Upsert response data:", JSON.stringify(data, null, 2))
    console.log("📡 [SAVE DEBUG] Upsert response error:", error)

    if (error) {
      console.error("❌ [SAVE DEBUG] Database upsert failed:", error)
      return { 
        success: false, 
        error: `Database upsert failed: ${error.message}`,
        details: { 
          supabaseError: error,
          upsertData,
          locationId,
          updatesCount: updates.length,
          status,
          statusText
        }
      }
    }

    // Verify the save by reading back the data
    console.log("🔍 [SAVE DEBUG] Verifying save by reading back data...")
    const { data: verifyData, error: verifyError } = await supabase
      .from("location_treatments")
      .select("*")
      .eq("location_id", locationId)

    if (verifyError) {
      console.error("❌ [SAVE DEBUG] Error verifying save:", verifyError)
    } else {
      console.log("✅ [SAVE DEBUG] Verification - records after save:", verifyData?.length || 0)
      console.log("✅ [SAVE DEBUG] Verification data:", JSON.stringify(verifyData, null, 2))
      
      // Check if our changes are actually there
      const verificationResults = updates.map(update => {
        const savedRecord = verifyData?.find(r => r.treatment_id === update.treatment_id)
        const matches = savedRecord && 
          savedRecord.is_active === update.is_active &&
          savedRecord.price === update.price &&
          savedRecord.price_adjustment === update.price_adjustment &&
          savedRecord.duration_minutes === update.duration_minutes
        
        return {
          treatment_id: update.treatment_id,
          expected: update,
          actual: savedRecord,
          matches
        }
      })
      
      console.log("🔍 [SAVE DEBUG] Verification results:", JSON.stringify(verificationResults, null, 2))
      
      const allMatched = verificationResults.every(r => r.matches)
      if (!allMatched) {
        console.error("❌ [SAVE DEBUG] Data verification failed - saved data doesn't match expected!")
        return {
          success: false,
          error: "Data verification failed - changes were not saved correctly",
          details: { verificationResults, upsertData, verifyData }
        }
      }
    }

    console.log("✅ [SAVE DEBUG] === updateLocationTreatments completed successfully ===")
    return { 
      success: true,
      details: {
        recordsProcessed: data?.length || 0,
        locationId,
        updatesCount: updates.length,
        timestamp,
        verificationPassed: true
      }
    }
  } catch (error) {
    console.error("❌ [SAVE DEBUG] Exception in updateLocationTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      details: {
        errorType: error instanceof Error ? error.constructor.name : 'Unknown',
        locationId,
        updatesCount: updates.length,
        stack: error instanceof Error ? error.stack : undefined
      }
    }
  }
}

// Update single location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: Partial<LocationTreatmentUpdate>,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatment called with:", { locationId, treatmentId, updates })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return { success: false, error: 'Cannot update location treatment: database not available' }
    }

    const supabase = createServiceRoleClient()
    
    // Check if record exists first
    const { data: existing } = await supabase
      .from("location_treatments")
      .select("id")
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)
      .single()

    if (existing) {
      // Update existing record
      const { error } = await supabase
        .from("location_treatments")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("location_id", locationId)
        .eq("treatment_id", treatmentId)

      if (error) {
        console.error("❌ [DEBUG] Error updating location treatment:", error)
        return { success: false, error: error.message }
      }
    } else {
      // Insert new record
      const { error } = await supabase
        .from("location_treatments")
        .insert({
          location_id: locationId,
          treatment_id: treatmentId,
          is_active: false,
          price_adjustment: 0,
          price: null,
          duration_minutes: null,
          ...updates,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })

      if (error) {
        console.error("❌ [DEBUG] Error inserting location treatment:", error)
        return { success: false, error: error.message }
      }
    }

    console.log("✅ [DEBUG] Location treatment updated successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationTreatment:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Add treatment to location
export async function addTreatmentToLocation(
  locationId: string,
  treatmentId: string,
  settings: Partial<LocationTreatmentUpdate>,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] addTreatmentToLocation called with:", { locationId, treatmentId, settings })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return { success: false, error: 'Cannot add treatment to location: database not available' }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase.from("location_treatments").insert({
      location_id: locationId,
      treatment_id: treatmentId,
      is_active: settings.is_active ?? false,
      price_adjustment: settings.price_adjustment ?? 0,
      price: settings.price ?? null,
      duration_minutes: settings.duration_minutes ?? null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    if (error) {
      console.error("❌ [DEBUG] Error adding treatment to location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Treatment added to location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in addTreatmentToLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Remove treatment from location
export async function removeTreatmentFromLocation(
  locationId: string,
  treatmentId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] removeTreatmentFromLocation called with:", { locationId, treatmentId })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return { success: false, error: 'Cannot remove treatment from location: database not available' }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from("location_treatments")
      .delete()
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("❌ [DEBUG] Error removing treatment from location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Treatment removed from location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in removeTreatmentFromLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update location addon
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: { is_available: boolean; price_adjustment?: number },
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationAddon called with:", { locationId, addonId, updates })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return { success: false, error: 'Cannot update location addon: database not available' }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase.from("location_addons").upsert({
      location_id: locationId,
      addon_id: addonId,
      ...updates,
      updated_at: new Date().toISOString(),
    })

    if (error) {
      console.error("❌ [DEBUG] Error updating location addon:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location addon updated successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationAddon:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getLocationStaff called with:", locationId)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Location staff database unavailable')
      return []
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("location_id", locationId)
      .order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return []
    }

    console.log("✅ [DEBUG] Location staff fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
    return []
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string) {
  return getLocationStaff(locationId)
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUnassignedUsers called")

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Unassigned users database unavailable')
      return []
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .is("location_id", null)
      .eq("is_active", true)
      .order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching unassigned users:", error)
      return []
    }

    console.log("✅ [DEBUG] Unassigned users fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    return []
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] assignUserToLocation called with:", { userId, locationId })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return { success: false, error: 'Cannot assign user to location: database not available' }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("❌ [DEBUG] Error assigning user to location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User assigned to location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in assignUserToLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] removeUserFromLocation called with:", { userId, locationId })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return { success: false, error: 'Cannot remove user from location: database not available' }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ [DEBUG] Error removing user from location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User removed from location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in removeUserFromLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location treatment price history
export async function getLocationTreatmentPriceHistory(locationId: string): Promise<LocationTreatmentPriceHistory[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatmentPriceHistory called with:", locationId)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Price history database unavailable')
      return []
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("location_treatment_price_history")
      .select(`
        *,
        user_profile:user_profiles(
          full_name
        )
      `)
      .eq("location_id", locationId)
      .order("changed_at", { ascending: false })

    if (error) {
      console.error("❌ [DEBUG] Error fetching price history:", error)
      return []
    }

    console.log("✅ [DEBUG] Price history fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatmentPriceHistory:", error)
    return []
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations(
  params: CopyTreatmentsBetweenLocationsParams,
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  try {
    console.log("🔍 [DEBUG] copyTreatmentsBetweenLocations called with:", params)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return { success: false, error: 'Cannot copy treatments: database not available' }
    }

    const supabase = createServiceRoleClient()
    
    // Get treatments from source location
    const { data: sourceTreatments, error: fetchError } = await supabase
      .from("location_treatments")
      .select("*")
      .eq("location_id", params.from_location_id)
      .eq("is_active", true)

    if (fetchError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", fetchError)
      return { success: false, error: fetchError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { success: true, copied_count: 0 }
    }

    // Copy treatments to destination location
    const treatmentsToCopy = sourceTreatments.map((treatment) => ({
      location_id: params.to_location_id,
      treatment_id: treatment.treatment_id,
      is_active: params.copy_settings.copy_status ? treatment.is_active : false,
      price_adjustment: params.copy_settings.copy_pricing ? treatment.price_adjustment : 0,
      price: params.copy_settings.copy_pricing ? treatment.price : null,
      duration_minutes: params.copy_settings.copy_duration ? treatment.duration_minutes : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    const { error: insertError } = await supabase.from("location_treatments").upsert(treatmentsToCopy, {
      onConflict: "location_id,treatment_id",
      ignoreDuplicates: !params.copy_settings.overwrite_existing,
    })

    if (insertError) {
      console.error("❌ [DEBUG] Error copying treatments:", insertError)
      return { success: false, error: insertError.message }
    }

    console.log("✅ [DEBUG] Treatments copied successfully:", treatmentsToCopy.length)
    return { success: true, copied_count: treatmentsToCopy.length }
  } catch (error) {
    console.error("❌ [DEBUG] Error in copyTreatmentsBetweenLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Copy treatments to location (alias)
export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  return copyTreatmentsBetweenLocations({
    from_location_id: fromLocationId,
    to_location_id: toLocationId,
    copy_settings: {
      copy_pricing: true,
      copy_duration: true,
      copy_status: false,
      overwrite_existing: false,
    },
  })
}

// Calculate final price for a treatment at a location
export function calculateFinalPrice(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.price !== null && locationTreatment.price !== undefined) {
    return locationTreatment.price
  }
  return treatment.base_price + (locationTreatment.price_adjustment || 0)
}

// Calculate final duration for a treatment at a location
export function calculateFinalDuration(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.duration_minutes !== null && locationTreatment.duration_minutes !== undefined) {
    return locationTreatment.duration_minutes
  }
  return treatment.duration
}

// Get location rooms
export async function getLocationRooms(locationId: string) {
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        error: connectionTest.error,
        rooms: [],
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("rooms")
      .select(`
        *,
        room_types (
          id,
          name,
          color,
          icon,
          description
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching location rooms:", error)
      return {
        success: false,
        error: error.message,
        rooms: [],
      }
    }

    return {
      success: true,
      rooms: data || [],
      error: null,
    }
  } catch (error) {
    console.error("Unexpected error fetching location rooms:", error)
    return {
      success: false,
      error: "An unexpected error occurred",
      rooms: [],
    }
  }
}

// Get location equipment
export async function getLocationEquipment(locationId: string) {
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        error: connectionTest.error,
        equipment: [],
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("equipment_inventory")
      .select(`
        *,
        equipment (
          id,
          name,
          description,
          is_portable,
          requires_booking
        )
      `)
      .eq("location_id", locationId)
      .gt("quantity_available", 0)

    if (error) {
      console.error("Error fetching location equipment:", error)
      return {
        success: false,
        error: error.message,
        equipment: [],
      }
    }

    return {
      success: true,
      equipment: data || [],
      error: null,
    }
  } catch (error) {
    console.error("Unexpected error fetching location equipment:", error)
    return {
      success: false,
      error: "An unexpected error occurred",
      equipment: [],
    }
  }
}
