import { createClient, createServiceRoleClient } from './supabase'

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
  is_active: boolean
  created_at: string
  updated_at: string
  settings?: LocationSettings
}

export interface LocationSettings {
  id: string
  location_id: string
  business_hours?: Record<string, any>
  booking_settings?: Record<string, any>
  notification_settings?: Record<string, any>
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

export interface CreateLocationData {
  name: string
  slug?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  description?: string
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
  description?: string
  is_active?: boolean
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

// Get all locations
export async function getLocations(): Promise<{
  success: boolean
  data?: Location[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select(`
        *,
        settings:location_settings(*)
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('Error fetching locations:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Unexpected error fetching locations:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get all locations (including inactive ones) - admin only
export async function getAllLocations(): Promise<{
  success: boolean
  data?: Location[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select(`
        *,
        settings:location_settings(*)
      `)
      .order('name')
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get all active locations
export async function getAllActiveLocations(): Promise<{
  success: boolean
  data?: Location[]
  error?: string
}> {
  try {
    const result = await getLocations()
    
    if (!result.success) {
      return result
    }
    
    const activeLocations = result.data?.filter(location => location.is_active) || []
    
    return {
      ...result,
      data: activeLocations
    }
  } catch (error) {
    console.error('Error in getAllActiveLocations:', error)
    
    return {
      success: false,
      data: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location by ID
export async function getLocationById(id: string): Promise<{
  success: boolean
  data?: Location
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select(`
        *,
        settings:location_settings(*)
      `)
      .eq('id', id)
      .single()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<{
  success: boolean
  data?: Location
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select(`
        *,
        settings:location_settings(*)
      `)
      .eq('slug', slug)
      .eq('is_active', true)
      .single()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create new location
export async function createLocation(locationData: CreateLocationData): Promise<{
  success: boolean
  data?: Location
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Validate required fields
    if (!locationData.name) {
      return {
        success: false,
        error: 'Location name is required'
      }
    }
    
    // Generate slug if not provided
    const slug = locationData.slug || generateSlug(locationData.name)
    
    // Check if slug already exists
    const { data: existingLocation } = await supabase
      .from('locations')
      .select('id')
      .eq('slug', slug)
      .single()
    
    if (existingLocation) {
      return {
        success: false,
        error: 'A location with this name already exists'
      }
    }
    
    const { data, error } = await supabase
      .from('locations')
      .insert([{
        name: locationData.name.trim(),
        slug,
        address: locationData.address?.trim(),
        city: locationData.city?.trim(),
        state: locationData.state?.trim(),
        zip_code: locationData.zip_code?.trim(),
        phone: locationData.phone?.trim(),
        email: locationData.email?.trim(),
        description: locationData.description?.trim(),
        is_active: true
      }])
      .select()
      .single()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update location
export async function updateLocation(id: string, locationData: UpdateLocationData): Promise<{
  success: boolean
  data?: Location
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const updateData: any = {
      updated_at: new Date().toISOString()
    }
    
    if (locationData.name !== undefined) {
      updateData.name = locationData.name.trim()
      // Update slug if name changed and no custom slug provided
      if (!locationData.slug) {
        updateData.slug = generateSlug(locationData.name)
      }
    }
    
    if (locationData.slug !== undefined) {
      const newSlug = generateSlug(locationData.slug)
      
      // Check if slug already exists (excluding current location)
      const { data: existingLocation } = await supabase
        .from('locations')
        .select('id')
        .eq('slug', newSlug)
        .neq('id', id)
        .single()
      
      if (existingLocation) {
        return {
          success: false,
          error: 'A location with this slug already exists'
        }
      }
      
      updateData.slug = newSlug
    }
    
    if (locationData.address !== undefined) {
      updateData.address = locationData.address?.trim()
    }
    if (locationData.city !== undefined) {
      updateData.city = locationData.city?.trim()
    }
    if (locationData.state !== undefined) {
      updateData.state = locationData.state?.trim()
    }
    if (locationData.zip_code !== undefined) {
      updateData.zip_code = locationData.zip_code?.trim()
    }
    if (locationData.phone !== undefined) {
      updateData.phone = locationData.phone?.trim()
    }
    if (locationData.email !== undefined) {
      updateData.email = locationData.email?.trim()
    }
    if (locationData.description !== undefined) {
      updateData.description = locationData.description?.trim()
    }
    if (locationData.is_active !== undefined) {
      updateData.is_active = locationData.is_active
    }
    
    const { data, error } = await supabase
      .from('locations')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        settings:location_settings(*)
      `)
      .single()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Soft delete location (set is_active to false)
export async function deleteLocation(id: string): Promise<{
  success: boolean
  error?: string
}> {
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

// Get available treatments for a location
export async function getAvailableLocationTreatments(locationId: string): Promise<{
  success: boolean
  data?: any[]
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
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string): Promise<{
  success: boolean
  data?: any[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('location_addon_settings')
      .select(`
        *,
        treatment_addons (
          id,
          name,
          description,
          price,
          duration,
          is_active
        )
      `)
      .eq('location_id', locationId)
      .eq('is_available', true)
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<{
  success: boolean
  data?: LocationTreatment[]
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
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get available treatments (all treatments that can be added to locations)
export async function getAvailableTreatments(locationId?: string): Promise<{
  success: boolean
  data?: any[]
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
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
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
  data?: any[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('user_location_assignments')
      .select(`
        *,
        user_profiles (
          id,
          email,
          full_name,
          role,
          is_active
        )
      `)
      .eq('location_id', locationId)
      .eq('is_active', true)
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get unassigned users
export async function getUnassignedUsers(locationId: string): Promise<{
  success: boolean
  data?: any[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Get all active users
    const { data: allUsers, error: usersError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('is_active', true)
    
    if (usersError) {
      return {
        success: false,
        error: usersError.message
      }
    }
    
    // Get users already assigned to this location
    const { data: assignedUsers, error: assignedError } = await supabase
      .from('user_location_assignments')
      .select('user_id')
      .eq('location_id', locationId)
      .eq('is_active', true)
    
    if (assignedError) {
      return {
        success: false,
        error: assignedError.message
      }
    }
    
    const assignedUserIds = assignedUsers?.map(a => a.user_id) || []
    const unassignedUsers = allUsers?.filter(user => !assignedUserIds.includes(user.id)) || []
    
    return {
      success: true,
      data: unassignedUsers
    }
  } catch (error) {
    return {
      success: false,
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
      .from('user_location_assignments')
      .upsert([{
        user_id: userId,
        location_id: locationId,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }], {
        onConflict: 'user_id,location_id'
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

// Remove user from location
export async function removeUserFromLocation(
  userId: string, 
  locationId: string
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('user_location_assignments')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('location_id', locationId)
    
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

// Get location treatment price history
export async function getLocationTreatmentPriceHistory(
  locationId: string, 
  treatmentId: string
): Promise<{
  success: boolean
  data?: any[]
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
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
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
export async function calculateFinalPrice(
  locationId: string, 
  treatmentId: string
): Promise<{
  success: boolean
  price?: number
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Get location-specific pricing
    const { data: locationSetting, error: locationError } = await supabase
      .from('treatment_location_settings')
      .select('custom_price')
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
      .single()
    
    if (locationError && locationError.code !== 'PGRST116') {
      return {
        success: false,
        error: locationError.message
      }
    }
    
    // If custom price exists, use it
    if (locationSetting?.custom_price) {
      return {
        success: true,
        price: locationSetting.custom_price
      }
    }
    
    // Otherwise, get base price from treatment
    const { data: treatment, error: treatmentError } = await supabase
      .from('treatments')
      .select('base_price')
      .eq('id', treatmentId)
      .single()
    
    if (treatmentError) {
      return {
        success: false,
        error: treatmentError.message
      }
    }
    
    return {
      success: true,
      price: treatment.base_price
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Calculate final duration for a treatment at a location
export async function calculateFinalDuration(
  locationId: string, 
  treatmentId: string
): Promise<{
  success: boolean
  duration?: number
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Get location-specific duration
    const { data: locationSetting, error: locationError } = await supabase
      .from('treatment_location_settings')
      .select('custom_duration')
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
      .single()
    
    if (locationError && locationError.code !== 'PGRST116') {
      return {
        success: false,
        error: locationError.message
      }
    }
    
    // If custom duration exists, use it
    if (locationSetting?.custom_duration) {
      return {
        success: true,
        duration: locationSetting.custom_duration
      }
    }
    
    // Otherwise, get base duration from treatment
    const { data: treatment, error: treatmentError } = await supabase
      .from('treatments')
      .select('duration')
      .eq('id', treatmentId)
      .single()
    
    if (treatmentError) {
      return {
        success: false,
        error: treatmentError.message
      }
    }
    
    return {
      success: true,
      duration: treatment.duration
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<{
  success: boolean
  data?: LocationAddon[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('location_addon_settings')
      .select('*')
      .eq('location_id', locationId)
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Copy treatments to location
export async function copyTreatmentsToLocation(
  treatmentIds: string[], 
  locationId: string
): Promise<{
  success: boolean
  error?: string
}> {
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
      .upsert(treatmentSettings, {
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

// Update location treatment
export async function updateLocationTreatment(
  locationId: string, 
  treatmentId: string, 
  updates: { custom_price?: number; custom_duration?: number; is_available?: boolean }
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

// Get location settings
export async function getLocationSettings(locationId: string): Promise<{
  success: boolean
  data?: LocationSettings
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('location_settings')
      .select('*')
      .eq('location_id', locationId)
      .single()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update location settings
export async function updateLocationSettings(
  locationId: string,
  settings: {
    business_hours?: Record<string, any>
    booking_settings?: Record<string, any>
    notification_settings?: Record<string, any>
  }
): Promise<{
  success: boolean
  data?: LocationSettings
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('location_settings')
      .upsert({
        location_id: locationId,
        business_hours: settings.business_hours,
        booking_settings: settings.booking_settings,
        notification_settings: settings.notification_settings,
        updated_at: new Date().toISOString()
      })
      .select()
      .single()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Check if location slug is available
export async function isSlugAvailable(slug: string, excludeId?: string): Promise<{
  success: boolean
  available?: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    let query = supabase
      .from('locations')
      .select('id')
      .eq('slug', slug)
    
    if (excludeId) {
      query = query.neq('id', excludeId)
    }
    
    const { data, error } = await query.single()
    
    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found" error
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      available: !data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get locations with treatment counts
export async function getLocationsWithStats(): Promise<{
  success: boolean
  data?: (Location & { treatment_count: number; active_treatments: number })[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select(`
        *,
        treatment_location_settings(
          treatment_id,
          is_available,
          treatments(is_active)
        )
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    // Process the data to add treatment counts
    const processedData = data?.map(location => {
      const treatmentSettings = location.treatment_location_settings || []
      const treatment_count = treatmentSettings.length
      const active_treatments = treatmentSettings.filter(
        (setting: any) => setting.is_available && setting.treatments?.is_active
      ).length
      
      return {
        ...location,
        treatment_count,
        active_treatments
      }
    }) || []
    
    return {
      success: true,
      data: processedData
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
