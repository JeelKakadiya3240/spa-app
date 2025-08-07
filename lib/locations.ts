import { createClient } from './supabase'

export interface Location {
  id: string
  name: string
  slug: string
  address: string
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
  custom_price?: number
  custom_duration?: number
  is_available: boolean
  created_at: string
  updated_at: string
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  custom_price?: number
  is_available: boolean
  created_at: string
  updated_at: string
}

export interface LocationStaff {
  id: string
  location_id: string
  user_id: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Get all locations
export async function getLocations(): Promise<{
  success: boolean
  locations: Location[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [DEBUG] getLocations called')

  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching locations:', error)
      return {
        success: false,
        locations: [],
        source: 'error',
        error: error.message
      }
    }
    
    console.log(`✅ Loaded ${data?.length || 0} locations from database`)
    
    return {
      success: true,
      locations: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getLocations:', error)
    
    return {
      success: false,
      locations: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get all locations (alias)
export async function getAllLocations(): Promise<{
  success: boolean
  locations: Location[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  return getLocations()
}

// Get all active locations
export async function getAllActiveLocations(): Promise<{
  success: boolean
  locations: Location[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const result = await getLocations()
    
    if (!result.success) {
      return result
    }
    
    const activeLocations = result.locations.filter(location => location.is_active)
    
    return {
      ...result,
      locations: activeLocations
    }
  } catch (error) {
    console.error('❌ Error in getAllActiveLocations:', error)
    
    return {
      success: false,
      locations: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<{
  success: boolean
  location: Location | null
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('slug', slug)
      .single()
    
    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
      console.error('❌ Database error fetching location by slug:', error)
      return {
        success: false,
        location: null,
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      location: data || null,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getLocationBySlug:', error)
    
    return {
      success: false,
      location: null,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create new location
export async function createLocation(locationData: Partial<Location>): Promise<{
  success: boolean
  location?: Location
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .insert([{
        ...locationData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error creating location:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      location: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in createLocation:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update location
export async function updateLocation(id: string, updates: Partial<Location>): Promise<{
  success: boolean
  location?: Location
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .update({ 
        ...updates, 
        updated_at: new Date().toISOString() 
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error updating location:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      location: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in updateLocation:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Delete location (soft delete)
export async function deleteLocation(id: string): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Soft delete by setting is_active = false
    const { error } = await supabase
      .from('locations')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
    
    if (error) {
      console.error('❌ Database error deleting location:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in deleteLocation:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get available treatments for a location
export async function getAvailableLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .select(`
        *,
        treatments (
          id,
          name,
          description,
          duration,
          base_price,
          category_id,
          is_active
        )
      `)
      .eq('location_id', locationId)
      .eq('is_available', true)
    
    if (error) {
      console.error('❌ Database error fetching location treatments:', error)
      return {
        success: false,
        treatments: [],
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      treatments: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getAvailableLocationTreatments:', error)
    
    return {
      success: false,
      treatments: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string): Promise<{
  success: boolean
  addons: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching location addons:', error)
      return {
        success: false,
        addons: [],
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      addons: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getAvailableLocationAddons:', error)
    
    return {
      success: false,
      addons: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments: LocationTreatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .select(`
        *,
        treatment:treatments(
          id,
          name,
          base_price,
          duration
        )
      `)
      .eq('location_id', locationId)
      .order('created_at')
    
    if (error) {
      console.error('❌ Database error fetching location treatments:', error)
      return {
        success: false,
        treatments: [],
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      treatments: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getLocationTreatments:', error)
    
    return {
      success: false,
      treatments: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get available treatments (all treatments that can be added to locations)
export async function getAvailableTreatments(locationId?: string): Promise<{
  success: boolean
  treatments: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    let query = supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(name, color)
      `)
      .eq('is_active', true)
      .order('name')
    
    if (locationId) {
      query = query.select(`
        *,
        category:treatment_categories(name, color),
        location_settings:treatment_location_settings!inner(
          is_available,
          custom_price,
          price_adjustment
        )
      `)
      .eq('location_settings.location_id', locationId)
      .eq('location_settings.is_available', true)
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('❌ Database error fetching available treatments:', error)
      return {
        success: false,
        treatments: [],
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      treatments: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getAvailableTreatments:', error)
    
    return {
      success: false,
      treatments: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update location treatments
export async function updateLocationTreatments(
  locationId: string, 
  treatments: any[]
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // First, deactivate all existing treatments for this location
    const { error: deactivateError } = await supabase
      .from('treatment_location_settings')
      .update({ is_available: false })
      .eq('location_id', locationId)
    
    if (deactivateError) {
      return {
        success: false,
        error: deactivateError.message
      }
    }
    
    // Then, upsert the new treatments
    const treatmentSettings = treatments.map(treatment => ({
      location_id: locationId,
      treatment_id: treatment.id,
      custom_price: treatment.custom_price,
      custom_duration: treatment.custom_duration,
      is_available: true,
      updated_at: new Date().toISOString()
    }))
    
    const { error: upsertError } = await supabase
      .from('treatment_location_settings')
      .upsert(treatmentSettings, {
        onConflict: 'location_id,treatment_id'
      })
    
    if (upsertError) {
      return {
        success: false,
        error: upsertError.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Add treatment to location
export async function addTreatmentToLocation(
  locationId: string, 
  treatmentId: string, 
  settings?: { custom_price?: number; custom_duration?: number }
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('treatment_location_settings')
      .upsert([{
        location_id: locationId,
        treatment_id: treatmentId,
        custom_price: settings?.custom_price,
        custom_duration: settings?.custom_duration,
        is_available: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }], {
        onConflict: 'location_id,treatment_id'
      })
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Remove treatment from location
export async function removeTreatmentFromLocation(
  locationId: string, 
  treatmentId: string
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('treatment_location_settings')
      .update({ 
        is_available: false,
        updated_at: new Date().toISOString()
      })
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<{
  success: boolean
  staff: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('user_profiles')
      .select(`
        id,
        full_name,
        email,
        role,
        is_active,
        created_at
      `)
      .eq('location_id', locationId)
      .eq('is_active', true)
      .order('full_name')
    
    if (error) {
      console.error('❌ Database error fetching location staff:', error)
      return {
        success: false,
        staff: [],
        source: 'error',
        error: error.message
      }
    }
    
    // Map to LocationStaff format
    const mappedStaff = (data || []).map(user => ({
      id: `staff-${user.id}`,
      location_id: locationId,
      user_id: user.id,
      role: user.role,
      is_active: user.is_active,
      created_at: user.created_at,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email
      }
    }))
    
    return {
      success: true,
      staff: mappedStaff,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getLocationStaff:', error)
    
    return {
      success: false,
      staff: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<{
  success: boolean
  users: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .is('location_id', null)
      .eq('is_active', true)
      .order('full_name')
    
    if (error) {
      console.error('❌ Database error fetching unassigned users:', error)
      return {
        success: false,
        users: [],
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      users: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getUnassignedUsers:', error)
    
    return {
      success: false,
      users: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string, 
  locationId: string
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('user_profiles')
      .update({ 
        location_id: locationId,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
    
    if (error) {
      console.error('❌ Error assigning user to location:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return { success: true }
  } catch (error) {
    console.error('❌ Error in assignUserToLocation:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Remove user from location
export async function removeUserFromLocation(userId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('user_profiles')
      .update({ 
        location_id: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
    
    if (error) {
      console.error('❌ Error removing user from location:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return { success: true }
  } catch (error) {
    console.error('❌ Error in removeUserFromLocation:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location treatment price history
export async function getLocationTreatmentPriceHistory(
  locationId: string, 
  treatmentId: string
): Promise<{
  success: boolean
  history: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_price_history')
      .select('*')
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('❌ Database error fetching price history:', error)
      return {
        success: false,
        history: [],
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      history: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getLocationTreatmentPriceHistory:', error)
    
    return {
      success: false,
      history: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations(
  fromLocationId: string, 
  toLocationId: string
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Get treatments from source location
    const { data: sourceTreatments, error: sourceError } = await supabase
      .from('treatment_location_settings')
      .select('*')
      .eq('location_id', fromLocationId)
      .eq('is_available', true)
    
    if (sourceError) {
      return {
        success: false,
        error: sourceError.message
      }
    }
    
    if (!sourceTreatments || sourceTreatments.length === 0) {
      return {
        success: true // No treatments to copy
      }
    }
    
    // Copy treatments to destination location
    const treatmentSettings = sourceTreatments.map(treatment => ({
      location_id: toLocationId,
      treatment_id: treatment.treatment_id,
      custom_price: treatment.custom_price,
      custom_duration: treatment.custom_duration,
      is_available: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }))
    
    const { error: copyError } = await supabase
      .from('treatment_location_settings')
      .upsert(treatmentSettings, {
        onConflict: 'location_id,treatment_id'
      })
    
    if (copyError) {
      return {
        success: false,
        error: copyError.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Calculate final price for a treatment at a location
export function calculateFinalPrice(basePrice: number, customPrice?: number, priceAdjustment?: number): number {
  if (customPrice !== undefined && customPrice !== null) {
    return customPrice
  }

  if (priceAdjustment !== undefined && priceAdjustment !== null) {
    return basePrice + priceAdjustment
  }

  return basePrice
}

// Calculate final duration for a treatment at a location
export function calculateFinalDuration(baseDuration: number, durationAdjustment?: number): number {
  if (durationAdjustment !== undefined && durationAdjustment !== null) {
    return baseDuration + durationAdjustment
  }

  return baseDuration
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<{
  success: boolean
  addons: LocationAddon[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('location_addon_settings')
      .select('*')
      .eq('location_id', locationId)
    
    if (error) {
      console.error('❌ Database error fetching location addons:', error)
      return {
        success: false,
        addons: [],
        source: 'error',
        error: error.message
      }
    }
    
    return {
      success: true,
      addons: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getLocationAddons:', error)
    
    return {
      success: false,
      addons: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Copy treatments to location
export async function copyTreatmentsToLocation(
  fromLocationId: string, 
  toLocationId: string
): Promise<{
  success: boolean
  error?: string
}> {
  return copyTreatmentsBetweenLocations(fromLocationId, toLocationId)
}

// Update location treatment
export async function updateLocationTreatment(
  locationId: string, 
  treatmentId: string, 
  updates: { custom_price?: number; custom_duration?: number; is_available?: boolean; price_adjustment?: number }
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('treatment_location_settings')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
    
    if (error) {
      console.error('❌ Error updating location treatment:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    console.error('❌ Error in updateLocationTreatment:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update location addon
export async function updateLocationAddon(
  locationId: string, 
  addonId: string, 
  updates: { custom_price?: number; is_available?: boolean }
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('location_addon_settings')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('location_id', locationId)
      .eq('addon_id', addonId)
    
    if (error) {
      console.error('❌ Error updating location addon:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    console.error('❌ Error in updateLocationAddon:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
