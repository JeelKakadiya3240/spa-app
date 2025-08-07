import { createServiceRoleClient, testDatabaseConnection } from './supabase'

export interface Location {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  email?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  custom_price?: number
  price_adjustment: number
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
    base_price: number
    duration: number
  }
}

export interface LocationStaff {
  id: string
  location_id: string
  user_id: string
  role: string
  is_active: boolean
  created_at: string
  user?: {
    id: string
    full_name: string
    email: string
  }
}

// Mock data for fallback
const mockLocations: Location[] = [
  {
    id: 'mock-1',
    name: 'Downtown Spa',
    slug: 'downtown-spa',
    address: '123 Main Street, Downtown',
    phone: '(555) 123-4567',
    email: 'downtown@jsospa.com',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-2',
    name: 'Westside Wellness',
    slug: 'westside-wellness',
    address: '456 West Avenue, Westside',
    phone: '(555) 234-5678',
    email: 'westside@jsospa.com',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-3',
    name: 'Eastside Retreat',
    slug: 'eastside-retreat',
    address: '789 East Boulevard, Eastside',
    phone: '(555) 345-6789',
    email: 'eastside@jsospa.com',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

export async function getLocations(): Promise<{
  success: boolean
  locations: Location[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [DEBUG] getLocations called')
  
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      console.warn('⚠️ Locations database unavailable, using fallback:', connectionTest.error)
      return {
        success: true,
        locations: mockLocations,
        source: 'mock',
        error: connectionTest.error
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
      success: true,
      locations: mockLocations,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getAllLocations(): Promise<{
  success: boolean
  locations: Location[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  return getLocations()
}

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
      success: true,
      locations: mockLocations.filter(l => l.is_active),
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getLocationBySlug(slug: string): Promise<{
  success: boolean
  location: Location | null
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const locationsResult = await getLocations()
    
    if (!locationsResult.success) {
      return {
        success: false,
        location: null,
        source: 'error',
        error: locationsResult.error
      }
    }
    
    const location = locationsResult.locations.find(l => l.slug === slug)
    
    return {
      success: true,
      location: location || null,
      source: locationsResult.source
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

export async function getLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments: LocationTreatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: true,
        treatments: [],
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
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
        success: true,
        treatments: [],
        source: 'mock',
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
      success: true,
      treatments: [],
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getAvailableLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments: LocationTreatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const result = await getLocationTreatments(locationId)
    
    if (!result.success) {
      return result
    }
    
    const availableTreatments = result.treatments.filter(treatment => treatment.is_available)
    
    return {
      ...result,
      treatments: availableTreatments
    }
    
  } catch (error) {
    console.error('❌ Error in getAvailableLocationTreatments:', error)
    
    return {
      success: true,
      treatments: [],
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getAvailableLocationAddons(locationId: string): Promise<{
  success: boolean
  addons: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: true,
        addons: [],
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching location addons:', error)
      return {
        success: true,
        addons: [],
        source: 'mock',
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
      success: true,
      addons: [],
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getLocationAddons(locationId: string): Promise<{
  success: boolean
  addons: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  return getAvailableLocationAddons(locationId)
}

export async function getAvailableTreatments(locationId: string): Promise<{
  success: boolean
  treatments: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: true,
        treatments: [],
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(name, color),
        location_settings:treatment_location_settings!inner(
          is_available,
          custom_price,
          price_adjustment
        )
      `)
      .eq('is_active', true)
      .eq('location_settings.location_id', locationId)
      .eq('location_settings.is_available', true)
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching available treatments:', error)
      return {
        success: true,
        treatments: [],
        source: 'mock',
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
      success: true,
      treatments: [],
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function updateLocationTreatments(locationId: string, treatments: any[]): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    // Update each treatment setting
    for (const treatment of treatments) {
      const { error } = await supabase
        .from('treatment_location_settings')
        .upsert({
          location_id: locationId,
          treatment_id: treatment.treatment_id,
          is_available: treatment.is_available,
          custom_price: treatment.custom_price,
          price_adjustment: treatment.price_adjustment || 0,
          updated_at: new Date().toISOString()
        })
      
      if (error) {
        console.error('❌ Error updating treatment setting:', error)
        return {
          success: false,
          error: error.message
        }
      }
    }
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ Error in updateLocationTreatments:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function addTreatmentToLocation(locationId: string, treatmentId: string, settings: any): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { error } = await supabase
      .from('treatment_location_settings')
      .insert({
        location_id: locationId,
        treatment_id: treatmentId,
        is_available: settings.is_available || true,
        custom_price: settings.custom_price,
        price_adjustment: settings.price_adjustment || 0
      })
    
    if (error) {
      console.error('❌ Error adding treatment to location:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ Error in addTreatmentToLocation:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function removeTreatmentFromLocation(locationId: string, treatmentId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { error } = await supabase
      .from('treatment_location_settings')
      .delete()
      .eq('location_id', locationId)
      .eq('treatment_id', treatmentId)
    
    if (error) {
      console.error('❌ Error removing treatment from location:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ Error in removeTreatmentFromLocation:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getLocationStaff(locationId: string): Promise<{
  success: boolean
  staff: LocationStaff[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: true,
        staff: [],
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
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
        success: true,
        staff: [],
        source: 'mock',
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
      success: true,
      staff: [],
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getUnassignedUsers(): Promise<{
  success: boolean
  users: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: true,
        users: [],
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .is('location_id', null)
      .eq('is_active', true)
      .order('full_name')
    
    if (error) {
      console.error('❌ Database error fetching unassigned users:', error)
      return {
        success: true,
        users: [],
        source: 'mock',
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
      success: true,
      users: [],
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function assignUserToLocation(userId: string, locationId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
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

export async function removeUserFromLocation(userId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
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

export async function getLocationTreatmentPriceHistory(locationId: string, treatmentId: string): Promise<{
  success: boolean
  history: any[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: true,
        history: [],
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    // For now, return empty history as we don't have a price history table
    return {
      success: true,
      history: [],
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in getLocationTreatmentPriceHistory:', error)
    
    return {
      success: true,
      history: [],
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function copyTreatmentsBetweenLocations(fromLocationId: string, toLocationId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    // Get treatments from source location
    const { data: sourceTreatments, error: fetchError } = await supabase
      .from('treatment_location_settings')
      .select('*')
      .eq('location_id', fromLocationId)
    
    if (fetchError) {
      return {
        success: false,
        error: fetchError.message
      }
    }
    
    // Copy treatments to destination location
    if (sourceTreatments && sourceTreatments.length > 0) {
      const treatmentsToInsert = sourceTreatments.map(treatment => ({
        location_id: toLocationId,
        treatment_id: treatment.treatment_id,
        is_available: treatment.is_available,
        custom_price: treatment.custom_price,
        price_adjustment: treatment.price_adjustment
      }))
      
      const { error: insertError } = await supabase
        .from('treatment_location_settings')
        .upsert(treatmentsToInsert)
      
      if (insertError) {
        return {
          success: false,
          error: insertError.message
        }
      }
    }
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ Error in copyTreatmentsBetweenLocations:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function copyTreatmentsToLocation(fromLocationId: string, toLocationId: string): Promise<{
  success: boolean
  error?: string
}> {
  return copyTreatmentsBetweenLocations(fromLocationId, toLocationId)
}

export function calculateFinalPrice(basePrice: number, customPrice?: number, priceAdjustment?: number): number {
  if (customPrice !== undefined && customPrice !== null) {
    return customPrice
  }
  
  if (priceAdjustment !== undefined && priceAdjustment !== null) {
    return basePrice + priceAdjustment
  }
  
  return basePrice
}

export function calculateFinalDuration(baseDuration: number, durationAdjustment?: number): number {
  if (durationAdjustment !== undefined && durationAdjustment !== null) {
    return baseDuration + durationAdjustment
  }
  
  return baseDuration
}

export async function updateLocationTreatment(locationId: string, treatmentId: string, updates: any): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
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
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ Error in updateLocationTreatment:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function updateLocationAddon(locationId: string, addonId: string, updates: any): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        error: 'Database connection unavailable'
      }
    }
    
    // For now, addons are global, so we just return success
    return { success: true }
    
  } catch (error) {
    console.error('❌ Error in updateLocationAddon:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function createLocation(locationData: Partial<Location>): Promise<{
  success: boolean
  location?: Location
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'error',
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('locations')
      .insert(locationData)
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

export async function updateLocation(id: string, updates: Partial<Location>): Promise<{
  success: boolean
  location?: Location
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'error',
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('locations')
      .update({ ...updates, updated_at: new Date().toISOString() })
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

export async function deleteLocation(id: string): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'error',
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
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
