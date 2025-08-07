import { createClient } from './supabase'

export interface Treatment {
  id: string
  name: string
  description?: string
  duration: number
  base_price: number
  category_id: string
  requires_consent: boolean
  consent_text?: string
  is_active: boolean
  created_at: string
  updated_at: string
  // Computed fields
  treatment_categories?: string
  consent_required?: boolean
  category?: {
    id: string
    name: string
    color: string
  }
  location_settings?: {
    location_id: string
    location_name?: string
    is_available: boolean
    custom_price?: number
    price_adjustment: number
    location?: {
      id: string
      name: string
    }
  }[]
}

export interface TreatmentCategory {
  id: string
  name: string
  description?: string
  color: string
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

// Get all treatments
export async function getTreatments(): Promise<{
  success: boolean
  treatments: Treatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(
          id,
          name,
          color
        ),
        location_settings:treatment_location_settings(
          location_id,
          is_available,
          custom_price,
          price_adjustment,
          location:locations(
            id,
            name
          )
        )
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching treatments:', error)
      return {
        success: false,
        treatments: [],
        source: 'error',
        error: error.message
      }
    }
    
    // Map the data to ensure proper structure
    const mappedTreatments = (data || []).map(treatment => ({
      ...treatment,
      treatment_categories: treatment.category_id || '',
      consent_required: treatment.requires_consent || false,
      location_settings: (treatment.location_settings || []).map((ls: any) => ({
        location_id: ls.location_id,
        location_name: ls.location?.name || `Location ${ls.location_id}`,
        is_available: ls.is_available || false,
        custom_price: ls.custom_price,
        price_adjustment: ls.price_adjustment || 0,
        location: ls.location
      }))
    }))
    
    console.log(`✅ Loaded ${mappedTreatments.length} treatments from database`)
    
    return {
      success: true,
      treatments: mappedTreatments,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getTreatments:', error)
    
    return {
      success: false,
      treatments: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get all treatments (alias for getTreatments)
export async function getAllTreatments(): Promise<{
  success: boolean
  treatments: Treatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  return getTreatments()
}

// Create new treatment
export async function createTreatment(treatmentData: Partial<Treatment>): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .insert([{
        ...treatmentData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select(`
        *,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .single()
    
    if (error) {
      console.error('❌ Database error creating treatment:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    // Map the response data
    const mappedTreatment = {
      ...data,
      treatment_categories: data.category_id || '',
      consent_required: data.requires_consent || false,
    }
    
    return {
      success: true,
      treatment: mappedTreatment,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in createTreatment:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update treatment
export async function updateTreatment(id: string, updates: Partial<Treatment>): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .update({ 
        ...updates, 
        updated_at: new Date().toISOString() 
      })
      .eq('id', id)
      .select(`
        *,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .single()
    
    if (error) {
      console.error('❌ Database error updating treatment:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    // Map the response data
    const mappedTreatment = {
      ...data,
      treatment_categories: data.category_id || '',
      consent_required: data.requires_consent || false,
    }
    
    return {
      success: true,
      treatment: mappedTreatment,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in updateTreatment:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Delete treatment (soft delete)
export async function deleteTreatment(id: string): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Soft delete by setting is_active = false
    const { error } = await supabase
      .from('treatments')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
    
    if (error) {
      console.error('❌ Database error deleting treatment:', error)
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
    console.error('❌ Error in deleteTreatment:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment categories
export async function getTreatmentCategories(): Promise<{
  success: boolean
  categories: TreatmentCategory[]
  source: 'database' | 'mock' | 'error'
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
      console.error('❌ Database error fetching treatment categories:', error)
      return {
        success: false,
        categories: [],
        source: 'error',
        error: error.message
      }
    }
    
    console.log(`✅ Loaded ${data?.length || 0} treatment categories from database`)
    
    return {
      success: true,
      categories: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ Error in getTreatmentCategories:', error)
    
    return {
      success: false,
      categories: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment addons
export async function getTreatmentAddons(): Promise<{
  success: boolean
  addons: TreatmentAddon[]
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
      console.error('❌ Database error fetching treatment addons:', error)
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
    console.error('❌ Error in getTreatmentAddons:', error)
    
    return {
      success: false,
      addons: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get all treatment addons (alias)
export async function getAllTreatmentAddons(): Promise<{
  success: boolean
  addons: TreatmentAddon[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  return getTreatmentAddons()
}

// Find client by email
export async function findClient(email: string): Promise<{
  success: boolean
  client?: Client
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
      client: data || undefined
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
  client?: Client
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
      client: data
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
  form?: FirstVisitForm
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
      form: data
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
  form?: FirstVisitForm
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
      form: data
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
