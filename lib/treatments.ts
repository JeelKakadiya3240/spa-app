import { createClient } from '@/lib/supabase'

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
    color?: string
  }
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

export interface ClientProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  phone?: string
  date_of_birth?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  preferred_location_id?: string
  membership_type?: string
  membership_status?: string
  created_at: string
  updated_at: string
}

export interface FirstVisitForm {
  id: string
  client_id: string
  location_id: string
  medical_history?: Record<string, any>
  lifestyle_info?: Record<string, any>
  treatment_goals?: string
  consent_forms?: Record<string, any>
  staff_notes?: string
  completed_at: string
  created_at: string
}

// Get all treatments
export async function getTreatments(): Promise<Treatment[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(id, name, color)
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('Error fetching treatments:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch treatments:', error)
    throw error
  }
}

// Alias for getAllTreatments
export const getAllTreatments = getTreatments

// Get treatment by ID
export async function getTreatmentById(id: string): Promise<Treatment | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(id, name, color)
      `)
      .eq('id', id)
      .single()
    
    if (error) {
      console.error('Error fetching treatment:', error)
      return null
    }
    
    return data
  } catch (error) {
    console.error('Failed to fetch treatment:', error)
    return null
  }
}

// Create treatment
export async function createTreatment(treatmentData: Partial<Treatment>): Promise<Treatment> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .insert([{
        ...treatmentData,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select(`
        *,
        category:treatment_categories(id, name, color)
      `)
      .single()
    
    if (error) {
      console.error('Error creating treatment:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to create treatment:', error)
    throw error
  }
}

// Update treatment
export async function updateTreatment(id: string, updates: Partial<Treatment>): Promise<Treatment> {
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
        category:treatment_categories(id, name, color)
      `)
      .single()
    
    if (error) {
      console.error('Error updating treatment:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to update treatment:', error)
    throw error
  }
}

// Soft delete treatment
export async function deleteTreatment(id: string): Promise<void> {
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
      console.error('Error deleting treatment:', error)
      throw error
    }
  } catch (error) {
    console.error('Failed to delete treatment:', error)
    throw error
  }
}

// Get all treatment addons
export async function getTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('Error fetching treatment addons:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch treatment addons:', error)
    throw error
  }
}

// Alias for getAllTreatmentAddons
export const getAllTreatmentAddons = getTreatmentAddons

// Create treatment addon
export async function createTreatmentAddon(addonData: Partial<TreatmentAddon>): Promise<TreatmentAddon> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .insert([{
        ...addonData,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Error creating treatment addon:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to create treatment addon:', error)
    throw error
  }
}

// Update treatment addon
export async function updateTreatmentAddon(id: string, updates: Partial<TreatmentAddon>): Promise<TreatmentAddon> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating treatment addon:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to update treatment addon:', error)
    throw error
  }
}

// Find client by email
export async function findClient(email: string): Promise<ClientProfile | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .select('*')
      .eq('email', email.toLowerCase())
      .single()
    
    if (error && error.code !== 'PGRST116') {
      console.error('Error finding client:', error)
      throw error
    }
    
    return data || null
  } catch (error) {
    console.error('Failed to find client:', error)
    return null
  }
}

// Create client profile
export async function createClient(clientData: Partial<ClientProfile>): Promise<ClientProfile> {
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
      console.error('Error creating client:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to create client:', error)
    throw error
  }
}

// Create first visit form
export async function createFirstVisitForm(formData: Partial<FirstVisitForm>): Promise<FirstVisitForm> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('first_visit_forms')
      .insert([{
        ...formData,
        completed_at: new Date().toISOString(),
        created_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Error creating first visit form:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to create first visit form:', error)
    throw error
  }
}

// Create location-specific first visit form
export async function createLocationFirstVisitForm(
  locationId: string,
  clientId: string,
  formData: Record<string, any>
): Promise<FirstVisitForm> {
  try {
    const firstVisitForm = await createFirstVisitForm({
      client_id: clientId,
      location_id: locationId,
      medical_history: formData.medical_history,
      lifestyle_info: formData.lifestyle_info,
      treatment_goals: formData.treatment_goals,
      consent_forms: formData.consent_forms,
      staff_notes: formData.staff_notes
    })
    
    return firstVisitForm
  } catch (error) {
    console.error('Failed to create location first visit form:', error)
    throw error
  }
}

// Track form analytics
export async function trackFormAnalytics(
  eventType: string,
  formId: string,
  locationId?: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('form_analytics')
      .insert([{
        event_type: eventType,
        form_id: formId,
        location_id: locationId,
        metadata: metadata,
        created_at: new Date().toISOString()
      }])
    
    if (error) {
      console.error('Error tracking form analytics:', error)
      // Don't throw error for analytics - it's not critical
    }
  } catch (error) {
    console.error('Failed to track form analytics:', error)
    // Don't throw error for analytics - it's not critical
  }
}

// Get treatment categories
export async function getTreatmentCategories(): Promise<Array<{
  id: string
  name: string
  color?: string
  description?: string
}>> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_categories')
      .select('*')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('Error fetching treatment categories:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch treatment categories:', error)
    throw error
  }
}

// Create treatment category
export async function createTreatmentCategory(categoryData: {
  name: string
  color?: string
  description?: string
}): Promise<{
  id: string
  name: string
  color?: string
  description?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatment_categories')
      .insert([{
        ...categoryData,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Error creating treatment category:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to create treatment category:', error)
    throw error
  }
}

// Get clients
export async function getClients(): Promise<ClientProfile[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching clients:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch clients:', error)
    throw error
  }
}

// Update client
export async function updateClient(id: string, updates: Partial<ClientProfile>): Promise<ClientProfile> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating client:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to update client:', error)
    throw error
  }
}
