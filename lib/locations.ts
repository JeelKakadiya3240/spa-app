import { createClient } from '@/lib/supabase'

export interface Location {
  id: string
  name: string
  slug: string
  address?: string
  city: string
  state: string
  zip_code?: string
  phone?: string
  email?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationTreatmentSetting {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  custom_price?: number
  custom_duration?: number
  notes?: string
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
    base_price: number
    duration: number
  }
}

export interface LocationAddonSetting {
  id: string
  location_id: string
  addon_id: string
  is_available: boolean
  custom_price?: number
  custom_duration?: number
  notes?: string
  created_at: string
  updated_at: string
  addon?: {
    id: string
    name: string
    price: number
    duration: number
  }
}

export interface LocationStaff {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  is_active: boolean
  user?: {
    id: string
    email: string
    full_name: string
    role: string
  }
}

// Generate slug from name
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

// Get all locations (including inactive ones) - this is the missing export
export async function getAllLocations(): Promise<Location[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .order('name')
    
    if (error) {
      console.error('Error fetching all locations:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch all locations:', error)
    throw error
  }
}

// Get active locations only
export async function getLocations(): Promise<Location[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('Error fetching locations:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch locations:', error)
    throw error
  }
}

// Get all active locations (alias)
export const getAllActiveLocations = getLocations

// Get location by ID
export async function getLocationById(id: string): Promise<Location | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) {
      console.error('Error fetching location:', error)
      return null
    }
    
    return data
  } catch (error) {
    console.error('Failed to fetch location:', error)
    return null
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<Location | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('slug', slug)
      .eq('is_active', true)
      .single()
    
    if (error) {
      console.error('Error fetching location by slug:', error)
      return null
    }
    
    return data
  } catch (error) {
    console.error('Failed to fetch location by slug:', error)
    return null
  }
}

// Create new location
export async function createLocation(locationData: Partial<Location>): Promise<Location> {
  try {
    const supabase = createClient()
    
    // Generate slug if not provided
    const slug = locationData.slug || generateSlug(locationData.name || '')
    
    const { data, error } = await supabase
      .from('locations')
      .insert([{
        ...locationData,
        slug,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Error creating location:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to create location:', error)
    throw error
  }
}

// Update location
export async function updateLocation(id: string, updates: Partial<Location>): Promise<Location> {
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
      console.error('Error updating location:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to update location:', error)
    throw error
  }
}

// Soft delete location (set is_active to false)
export async function deleteLocation(id: string): Promise<void> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('locations')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
    
    if (error) {
      console.error('Error deleting location:', error)
      throw error
    }
  } catch (error) {
    console.error('Failed to delete location:', error)
    throw error
  }
}

// Get available treatments for a location
export async function getAvailableLocationTreatments(locationId: string): Promise<LocationTreatmentSetting[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .select(`
        *,
        treatment:treatments(id, name, base_price, duration)
      `)
      .eq('location_id', locationId)
      .eq('is_available', true)
      .order('treatment.name')
    
    if (error) {
      console.error('Error fetching available location treatments:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch available location treatments:', error)
    throw error
  }
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string): Promise<LocationAddonSetting[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addon_location_settings')
      .select(`
        *,
        addon:treatment_addons(id, name, price, duration)
      `)
      .eq('location_id', locationId)
      .eq('is_available', true)
      .order('addon.name')
    
    if (error) {
      console.error('Error fetching available location addons:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch available location addons:', error)
    throw error
  }
}

// Get all location treatment settings
export async function getLocationTreatments(locationId: string): Promise<LocationTreatmentSetting[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .select(`
        *,
        treatment:treatments(id, name, base_price, duration)
      `)
      .eq('location_id', locationId)
      .order('treatment.name')
    
    if (error) {
      console.error('Error fetching location treatments:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch location treatments:', error)
    throw error
  }
}

// Get location addon settings
export async function getLocationAddons(locationId: string): Promise<LocationAddonSetting[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addon_location_settings')
      .select(`
        *,
        addon:treatment_addons(id, name, price, duration)
      `)
      .eq('location_id', locationId)
      .order('addon.name')
    
    if (error) {
      console.error('Error fetching location addons:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch location addons:', error)
    throw error
  }
}

// Get treatments that can be added to locations
export async function getAvailableTreatments(): Promise<Array<{
  id: string
  name: string
  base_price: number
  duration: number
}>> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select('id, name, base_price, duration')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('Error fetching available treatments:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch available treatments:', error)
    throw error
  }
}

// Update location treatment settings
export async function updateLocationTreatments(
  locationId: string,
  treatments: Array<{
    treatment_id: string
    is_available: boolean
    custom_price?: number
    custom_duration?: number
    notes?: string
  }>
): Promise<void> {
  try {
    const supabase = createClient()
    
    // Delete existing settings for this location
    await supabase
      .from('treatment_location_settings')
      .delete()
      .eq('location_id', locationId)
    
    // Insert new settings
    if (treatments.length > 0) {
      const { error } = await supabase
        .from('treatment_location_settings')
        .insert(
          treatments.map(treatment => ({
            location_id: locationId,
            ...treatment,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }))
        )
      
      if (error) {
        console.error('Error updating location treatments:', error)
        throw error
      }
    }
  } catch (error) {
    console.error('Failed to update location treatments:', error)
    throw error
  }
}

// Add treatment to location
export async function addTreatmentToLocation(
  locationId: string,
  treatmentId: string,
  settings?: {
    custom_price?: number
    custom_duration?: number
    notes?: string
  }
): Promise<LocationTreatmentSetting> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .insert([{
        location_id: locationId,
        treatment_id: treatmentId,
        is_available: true,
        ...settings,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select(`
        *,
        treatment:treatments(id, name, base_price, duration)
      `)
      .single()
    
    if (error) {
      console.error('Error adding treatment to location:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to add treatment to location:', error)
    throw error
  }
}

// Remove treatment from location (soft delete)
export async function removeTreatmentFromLocation(
  locationId: string,
  treatmentId: string
): Promise<void> {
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
      console.error('Error removing treatment from location:', error)
      throw error
    }
  } catch (error) {
    console.error('Failed to remove treatment from location:', error)
    throw error
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<LocationStaff[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('user_location_assignments')
      .select(`
        *,
        user:user_profiles(id, email, full_name, role)
      `)
      .eq('location_id', locationId)
      .eq('is_active', true)
      .order('assigned_at')
    
    if (error) {
      console.error('Error fetching location staff:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch location staff:', error)
    throw error
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<Array<{
  id: string
  email: string
  full_name: string
  role: string
}>> {
  try {
    const supabase = createClient()
    
    // Get all active users
    const { data: allUsers, error: usersError } = await supabase
      .from('user_profiles')
      .select('id, email, full_name, role')
      .eq('is_active', true)
    
    if (usersError) {
      console.error('Error fetching users:', usersError)
      throw usersError
    }
    
    // Get users with active location assignments
    const { data: assignedUsers, error: assignedError } = await supabase
      .from('user_location_assignments')
      .select('user_id')
      .eq('is_active', true)
    
    if (assignedError) {
      console.error('Error fetching assigned users:', assignedError)
      throw assignedError
    }
    
    const assignedUserIds = assignedUsers?.map(a => a.user_id) || []
    const unassignedUsers = allUsers?.filter(user => !assignedUserIds.includes(user.id)) || []
    
    return unassignedUsers
  } catch (error) {
    console.error('Failed to fetch unassigned users:', error)
    throw error
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('user_location_assignments')
      .insert([{
        user_id: userId,
        location_id: locationId,
        is_active: true,
        assigned_at: new Date().toISOString()
      }])
    
    if (error) {
      console.error('Error assigning user to location:', error)
      return { success: false, error: error.message }
    }
    
    return { success: true }
  } catch (error) {
    console.error('Failed to assign user to location:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('user_location_assignments')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('location_id', locationId)
    
    if (error) {
      console.error('Error removing user from location:', error)
      return { success: false, error: error.message }
    }
    
    return { success: true }
  } catch (error) {
    console.error('Failed to remove user from location:', error)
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
): Promise<Array<{
  price: number
  duration: number
  changed_at: string
  changed_by?: string
}>> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_price_history')
      .select('*')
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
      .order('changed_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching price history:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch price history:', error)
    throw error
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations(
  fromLocationId: string,
  toLocationId: string,
  treatmentIds?: string[]
): Promise<void> {
  try {
    const supabase = createClient()
    
    // Get source treatments
    let query = supabase
      .from('treatment_location_settings')
      .select('*')
      .eq('location_id', fromLocationId)
      .eq('is_available', true)
    
    if (treatmentIds && treatmentIds.length > 0) {
      query = query.in('treatment_id', treatmentIds)
    }
    
    const { data: sourceSettings, error: fetchError } = await query
    
    if (fetchError) {
      console.error('Error fetching source treatments:', fetchError)
      throw fetchError
    }
    
    if (!sourceSettings || sourceSettings.length === 0) {
      return
    }
    
    // Copy to destination location
    const { error: insertError } = await supabase
      .from('treatment_location_settings')
      .upsert(
        sourceSettings.map(setting => ({
          location_id: toLocationId,
          treatment_id: setting.treatment_id,
          is_available: setting.is_available,
          custom_price: setting.custom_price,
          custom_duration: setting.custom_duration,
          notes: setting.notes,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })),
        { onConflict: 'location_id,treatment_id' }
      )
    
    if (insertError) {
      console.error('Error copying treatments:', insertError)
      throw insertError
    }
  } catch (error) {
    console.error('Failed to copy treatments between locations:', error)
    throw error
  }
}

// Copy treatments to location (alias)
export const copyTreatmentsToLocation = copyTreatmentsBetweenLocations

// Calculate final price with location overrides
export function calculateFinalPrice(
  basePrice: number,
  customPrice?: number
): number {
  return customPrice ?? basePrice
}

// Calculate final duration with location overrides
export function calculateFinalDuration(
  baseDuration: number,
  customDuration?: number
): number {
  return customDuration ?? baseDuration
}

// Update individual location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: {
    is_available?: boolean
    custom_price?: number
    custom_duration?: number
    notes?: string
  }
): Promise<LocationTreatmentSetting> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
      .select(`
        *,
        treatment:treatments(id, name, base_price, duration)
      `)
      .single()
    
    if (error) {
      console.error('Error updating location treatment:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to update location treatment:', error)
    throw error
  }
}

// Update individual location addon
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: {
    is_available?: boolean
    custom_price?: number
    custom_duration?: number
    notes?: string
  }
): Promise<LocationAddonSetting> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addon_location_settings')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('location_id', locationId)
      .eq('addon_id', addonId)
      .select(`
        *,
        addon:treatment_addons(id, name, price, duration)
      `)
      .single()
    
    if (error) {
      console.error('Error updating location addon:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to update location addon:', error)
    throw error
  }
}
