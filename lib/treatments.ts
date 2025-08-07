import { createClient, createServiceRoleClient } from './supabase'

export interface Treatment {
  id: string
  name: string
  description?: string
  duration: number
  base_price: number
  category_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    description?: string
  }
  location_settings?: TreatmentLocationSetting[]
}

export interface TreatmentCategory {
  id: string
  name: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TreatmentAddon {
  id: string
  name: string
  description?: string
  price: number
  duration: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TreatmentLocationSetting {
  id: string
  treatment_id: string
  location_id: string
  custom_price?: number
  is_available: boolean
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  email: string
  first_name: string
  last_name: string
  phone?: string
  date_of_birth?: string
  emergency_contact?: string
  medical_conditions?: string
  allergies?: string
  preferred_therapist?: string
  membership_type?: string
  created_at: string
  updated_at: string
}

export interface FirstVisitForm {
  id: string
  client_id: string
  location_id: string
  treatment_id: string
  preferred_date: string
  preferred_time: string
  notes?: string
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  created_at: string
  updated_at: string
}

export interface CreateTreatmentData {
  name: string
  description?: string
  duration: number
  base_price: number
  category_id?: string
}

export interface UpdateTreatmentData {
  name?: string
  description?: string
  duration?: number
  base_price?: number
  category_id?: string
  is_active?: boolean
}

// Get all treatments with categories and location settings
export async function getTreatments(): Promise<{
  success: boolean
  data?: Treatment[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(id, name, description),
        location_settings:treatment_location_settings(
          id,
          location_id,
          custom_price,
          is_available
        )
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('Error fetching treatments:', error)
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
    console.error('Unexpected error fetching treatments:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Alias for getTreatments
export async function getAllTreatments(): Promise<{
  success: boolean
  data?: Treatment[]
  error?: string
}> {
  return getTreatments()
}

// Get treatments by category
export async function getTreatmentsByCategory(categoryId: string): Promise<{
  success: boolean
  data?: Treatment[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(id, name, description),
        location_settings:treatment_location_settings(
          id,
          location_id,
          custom_price,
          is_available
        )
      `)
      .eq('category_id', categoryId)
      .eq('is_active', true)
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

// Get treatments by location
export async function getTreatmentsByLocation(locationId: string): Promise<{
  success: boolean
  data?: Treatment[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(id, name, description),
        location_settings:treatment_location_settings!inner(
          id,
          location_id,
          custom_price,
          is_available
        )
      `)
      .eq('is_active', true)
      .eq('location_settings.location_id', locationId)
      .eq('location_settings.is_available', true)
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

// Get single treatment by ID
export async function getTreatmentById(id: string): Promise<{
  success: boolean
  data?: Treatment
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(id, name, description),
        location_settings:treatment_location_settings(
          id,
          location_id,
          custom_price,
          is_available
        )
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

// Create new treatment
export async function createTreatment(treatmentData: CreateTreatmentData): Promise<{
  success: boolean
  data?: Treatment
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Validate required fields
    if (!treatmentData.name || !treatmentData.duration || !treatmentData.base_price) {
      return {
        success: false,
        error: 'Name, duration, and base price are required'
      }
    }
    
    if (treatmentData.duration <= 0) {
      return {
        success: false,
        error: 'Duration must be greater than 0'
      }
    }
    
    if (treatmentData.base_price < 0) {
      return {
        success: false,
        error: 'Base price cannot be negative'
      }
    }
    
    const { data, error } = await supabase
      .from('treatments')
      .insert([{
        name: treatmentData.name.trim(),
        description: treatmentData.description?.trim(),
        duration: treatmentData.duration,
        base_price: treatmentData.base_price,
        category_id: treatmentData.category_id,
        is_active: true
      }])
      .select(`
        *,
        category:treatment_categories(id, name, description)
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

// Update treatment
export async function updateTreatment(id: string, treatmentData: UpdateTreatmentData): Promise<{
  success: boolean
  data?: Treatment
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Validate data if provided
    if (treatmentData.duration !== undefined && treatmentData.duration <= 0) {
      return {
        success: false,
        error: 'Duration must be greater than 0'
      }
    }
    
    if (treatmentData.base_price !== undefined && treatmentData.base_price < 0) {
      return {
        success: false,
        error: 'Base price cannot be negative'
      }
    }
    
    const updateData: any = {
      updated_at: new Date().toISOString()
    }
    
    if (treatmentData.name !== undefined) {
      updateData.name = treatmentData.name.trim()
    }
    if (treatmentData.description !== undefined) {
      updateData.description = treatmentData.description?.trim()
    }
    if (treatmentData.duration !== undefined) {
      updateData.duration = treatmentData.duration
    }
    if (treatmentData.base_price !== undefined) {
      updateData.base_price = treatmentData.base_price
    }
    if (treatmentData.category_id !== undefined) {
      updateData.category_id = treatmentData.category_id
    }
    if (treatmentData.is_active !== undefined) {
      updateData.is_active = treatmentData.is_active
    }
    
    const { data, error } = await supabase
      .from('treatments')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        category:treatment_categories(id, name, description)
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

// Soft delete treatment (set is_active to false)
export async function deleteTreatment(id: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('treatments')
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

// Get all treatment categories
export async function getTreatmentCategories(): Promise<{
  success: boolean
  data?: TreatmentCategory[]
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_categories')
      .select('*')
      .eq('is_active', true)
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

// Get all treatment addons
export async function getTreatmentAddons(): Promise<{
  success: boolean
  data?: TreatmentAddon[]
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

// Alias for getTreatmentAddons
export async function getAllTreatmentAddons(): Promise<{
  success: boolean
  data?: TreatmentAddon[]
  error?: string
}> {
  return getTreatmentAddons()
}

// Create treatment category
export async function createTreatmentCategory(categoryData: {
  name: string
  description?: string
}): Promise<{
  success: boolean
  data?: TreatmentCategory
  error?: string
}> {
  try {
    const supabase = createClient()
    
    if (!categoryData.name) {
      return {
        success: false,
        error: 'Category name is required'
      }
    }
    
    const { data, error } = await supabase
      .from('treatment_categories')
      .insert([{
        name: categoryData.name.trim(),
        description: categoryData.description?.trim(),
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

// Update treatment location settings
export async function updateTreatmentLocationSettings(
  treatmentId: string,
  locationId: string,
  settings: {
    custom_price?: number
    is_available?: boolean
  }
): Promise<{
  success: boolean
  data?: TreatmentLocationSetting
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_location_settings')
      .upsert({
        treatment_id: treatmentId,
        location_id: locationId,
        custom_price: settings.custom_price,
        is_available: settings.is_available ?? true,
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

// Get treatment price for specific location
export async function getTreatmentPrice(treatmentId: string, locationId: string): Promise<{
  success: boolean
  price?: number
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // First get the treatment base price
    const { data: treatment, error: treatmentError } = await supabase
      .from('treatments')
      .select('base_price')
      .eq('id', treatmentId)
      .single()
    
    if (treatmentError || !treatment) {
      return {
        success: false,
        error: 'Treatment not found'
      }
    }
    
    // Check for location-specific pricing
    const { data: locationSetting, error: settingError } = await supabase
      .from('treatment_location_settings')
      .select('custom_price')
      .eq('treatment_id', treatmentId)
      .eq('location_id', locationId)
      .single()
    
    // If there's a custom price for this location, use it
    const finalPrice = locationSetting?.custom_price ?? treatment.base_price
    
    return {
      success: true,
      price: finalPrice
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Find client by email
export async function findClient(email: string): Promise<{
  success: boolean
  data?: Client
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .select('*')
      .eq('email', email.toLowerCase())
      .single()
    
    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      data: data || undefined
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create new client
export async function createClient(clientData: Partial<Client>): Promise<{
  success: boolean
  data?: Client
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .insert([{
        ...clientData,
        email: clientData.email?.toLowerCase(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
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
      data: data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create first visit form
export async function createFirstVisitForm(formData: Partial<FirstVisitForm>): Promise<{
  success: boolean
  data?: FirstVisitForm
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('first_visit_forms')
      .insert([{
        ...formData,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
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
      data: data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create location-specific first visit form
export async function createLocationFirstVisitForm(
  locationId: string, 
  formData: Partial<FirstVisitForm>
): Promise<{
  success: boolean
  data?: FirstVisitForm
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('first_visit_forms')
      .insert([{
        ...formData,
        location_id: locationId,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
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
      data: data
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Track form analytics
export async function trackFormAnalytics(
  formId: string, 
  event: string, 
  metadata?: any
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('form_analytics')
      .insert([{
        form_id: formId,
        event,
        metadata,
        created_at: new Date().toISOString()
      }])
    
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
