import { createClient } from '@/lib/supabase'

export interface Location {
  id: string
  name: string
  slug: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  description?: string
  business_hours?: Record<string, any>
  amenities?: string[]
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
}

export interface LocationAddonSetting {
  id: string
  location_id: string
  addon_id: string
  is_available: boolean
  custom_price?: number
  notes?: string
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

// Get all active locations - THE MISSING EXPORT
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
    return []
  }
}

// Get all locations (including inactive)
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
    return []
  }
}

// Alias for getLocations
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

// Create location
export async function createLocation(locationData: Partial<Location>): Promise<Location> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .insert([{
        ...locationData,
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

// Soft delete location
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
export async function getAvailableLocationTreatments(locationId: string) {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .select(`
        *,
        treatment:treatments(*)
      `)
      .eq('location_id', locationId)
      .eq('is_available', true)
      .eq('treatments.is_active', true)
    
    if (error) {
      console.error('Error fetching available location treatments:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch available location treatments:', error)
    return []
  }
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string) {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addon_location_settings')
      .select(`
        *,
        addon:treatment_addons(*)
      `)
      .eq('location_id', locationId)
      .eq('is_available', true)
      .eq('treatment_addons.is_active', true)
    
    if (error) {
      console.error('Error fetching available location addons:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch available location addons:', error)
    return []
  }
}

// Get all treatment settings for a location
export async function getLocationTreatments(locationId: string): Promise<LocationTreatmentSetting[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .select(`
        *,
        treatment:treatments(*)
      `)
      .eq('location_id', locationId)
    
    if (error) {
      console.error('Error fetching location treatments:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch location treatments:', error)
    return []
  }
}

// Get treatments that can be added to a location
export async function getAvailableTreatments(locationId: string) {
  try {
    const supabase = createClient()
    
    // First get treatments already assigned to this location
    const { data: assignedTreatments, error: assignedError } = await supabase
      .from('treatment_location_settings')
      .select('treatment_id')
      .eq('location_id', locationId)
    
    if (assignedError) {
      console.error('Error fetching assigned treatments:', assignedError)
      throw assignedError
    }
    
    const assignedIds = assignedTreatments?.map(t => t.treatment_id) || []
    
    // Then get all active treatments not assigned to this location
    let query = supabase
      .from('treatments')
      .select('*')
      .eq('is_active', true)
    
    if (assignedIds.length > 0) {
      query = query.not('id', 'in', `(${assignedIds.join(',')})`)
    }
    
    const { data, error } = await query.order('name')
    
    if (error) {
      console.error('Error fetching available treatments:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch available treatments:', error)
    return []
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
    
    // Delete existing settings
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
  settings: {
    is_available?: boolean
    custom_price?: number
    custom_duration?: number
    notes?: string
  } = {}
): Promise<LocationTreatmentSetting> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .insert([{
        location_id: locationId,
        treatment_id: treatmentId,
        is_available: settings.is_available ?? true,
        custom_price: settings.custom_price,
        custom_duration: settings.custom_duration,
        notes: settings.notes,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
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

// Remove treatment from location
export async function removeTreatmentFromLocation(locationId: string, treatmentId: string): Promise<void> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('treatment_location_settings')
      .delete()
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

// Get staff assigned to a location
export async function getLocationStaff(locationId: string): Promise<LocationStaff[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('location_staff')
      .select(`
        *,
        user:users(*)
      `)
      .eq('location_id', locationId)
      .eq('is_active', true)
    
    if (error) {
      console.error('Error fetching location staff:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch location staff:', error)
    return []
  }
}

// Get users not assigned to any location
export async function getUnassignedUsers() {
  try {
    const supabase = createClient()
    
    // First get all assigned user IDs
    const { data: assignedUsers, error: assignedError } = await supabase
      .from('location_staff')
      .select('user_id')
      .eq('is_active', true)
    
    if (assignedError) {
      console.error('Error fetching assigned users:', assignedError)
      throw assignedError
    }
    
    const assignedIds = assignedUsers?.map(u => u.user_id) || []
    
    // Then get all users not in the assigned list
    let query = supabase
      .from('users')
      .select('*')
      .eq('is_active', true)
    
    if (assignedIds.length > 0) {
      query = query.not('id', 'in', `(${assignedIds.join(',')})`)
    }
    
    const { data, error } = await query.order('last_name')
    
    if (error) {
      console.error('Error fetching unassigned users:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch unassigned users:', error)
    return []
  }
}

// Assign user to location
export async function assignUserToLocation(
  locationId: string,
  userId: string,
  role: string = 'staff'
): Promise<LocationStaff> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('location_staff')
      .insert([{
        location_id: locationId,
        user_id: userId,
        role,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Error assigning user to location:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to assign user to location:', error)
    throw error
  }
}

// Remove user from location
export async function removeUserFromLocation(locationId: string, userId: string): Promise<void> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('location_staff')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('location_id', locationId)
      .eq('user_id', userId)
    
    if (error) {
      console.error('Error removing user from location:', error)
      throw error
    }
  } catch (error) {
    console.error('Failed to remove user from location:', error)
    throw error
  }
}

// Get treatment price history for a location
export async function getLocationTreatmentPriceHistory(locationId: string, treatmentId: string) {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_price_history')
      .select('*')
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching price history:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch price history:', error)
    return []
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations(
  fromLocationId: string,
  toLocationId: string
): Promise<void> {
  try {
    const supabase = createClient()
    
    // Get treatments from source location
    const { data: sourceTreatments, error: sourceError } = await supabase
      .from('treatment_location_settings')
      .select('*')
      .eq('location_id', fromLocationId)
    
    if (sourceError) {
      console.error('Error fetching source treatments:', sourceError)
      throw sourceError
    }
    
    if (!sourceTreatments || sourceTreatments.length === 0) {
      return
    }
    
    // Copy to destination location
    const treatmentsToCopy = sourceTreatments.map(treatment => ({
      location_id: toLocationId,
      treatment_id: treatment.treatment_id,
      is_available: treatment.is_available,
      custom_price: treatment.custom_price,
      custom_duration: treatment.custom_duration,
      notes: treatment.notes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }))
    
    const { error: insertError } = await supabase
      .from('treatment_location_settings')
      .insert(treatmentsToCopy)
    
    if (insertError) {
      console.error('Error copying treatments:', insertError)
      throw insertError
    }
  } catch (error) {
    console.error('Failed to copy treatments between locations:', error)
    throw error
  }
}

// Calculate final price with location overrides
export function calculateFinalPrice(basePrice: number, customPrice?: number): number {
  return customPrice ?? basePrice
}

// Calculate final duration with location overrides
export function calculateFinalDuration(baseDuration: number, customDuration?: number): number {
  return customDuration ?? baseDuration
}

// Get location addon settings
export async function getLocationAddons(locationId: string): Promise<LocationAddonSetting[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addon_location_settings')
      .select(`
        *,
        addon:treatment_addons(*)
      `)
      .eq('location_id', locationId)
    
    if (error) {
      console.error('Error fetching location addons:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch location addons:', error)
    return []
  }
}

// Copy treatments to location (bulk operation)
export async function copyTreatmentsToLocation(
  locationId: string,
  treatmentIds: string[]
): Promise<void> {
  try {
    const supabase = createClient()
    
    const treatmentSettings = treatmentIds.map(treatmentId => ({
      location_id: locationId,
      treatment_id: treatmentId,
      is_available: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }))
    
    const { error } = await supabase
      .from('treatment_location_settings')
      .insert(treatmentSettings)
    
    if (error) {
      console.error('Error copying treatments to location:', error)
      throw error
    }
  } catch (error) {
    console.error('Failed to copy treatments to location:', error)
    throw error
  }
}

// Update individual location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: Partial<LocationTreatmentSetting>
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
      .select()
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
  updates: Partial<LocationAddonSetting>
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
      .select()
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
