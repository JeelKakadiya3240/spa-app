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
}

export interface TreatmentCategory {
  id: string
  name: string
  description?: string
  color?: string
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

export interface ClientProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  phone?: string
  date_of_birth?: string
  emergency_contact?: string
  emergency_phone?: string
  medical_conditions?: string
  allergies?: string
  preferred_therapist?: string
  notes?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface FirstVisitForm {
  id: string
  client_id: string
  location_id: string
  medical_history?: string
  current_medications?: string
  allergies?: string
  skin_conditions?: string
  pregnancy_status?: string
  areas_of_concern?: string
  treatment_goals?: string
  preferred_pressure?: string
  temperature_preference?: string
  music_preference?: string
  additional_notes?: string
  consent_given: boolean
  signature?: string
  completed_at: string
  created_at: string
  updated_at: string
}

export interface FormAnalytics {
  id: string
  form_type: string
  location_id?: string
  event_type: string
  event_data?: Record<string, any>
  user_agent?: string
  ip_address?: string
  created_at: string
}

// Get all treatments - THE MISSING EXPORT
export async function getTreatments(): Promise<Treatment[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(name, color)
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
    return []
  }
}

// Get all treatments (alias)
export async function getAllTreatments(): Promise<Treatment[]> {
  return getTreatments()
}

// Get treatment addons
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
    return []
  }
}

// Get all treatment addons (alias)
export const getAllTreatmentAddons = getTreatmentAddons

// Find client by email
export async function findClient(email: string): Promise<ClientProfile | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .eq('is_active', true)
      .single()
    
    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned - client not found
        return null
      }
      console.error('Error finding client:', error)
      throw error
    }
    
    return data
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
        email: clientData.email?.toLowerCase().trim(),
        is_active: true,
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
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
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
  formData: Partial<FirstVisitForm>
): Promise<FirstVisitForm> {
  try {
    return await createFirstVisitForm({
      ...formData,
      location_id: locationId
    })
  } catch (error) {
    console.error('Failed to create location first visit form:', error)
    throw error
  }
}

// Track form analytics
export async function trackFormAnalytics(analyticsData: {
  form_type: string
  location_id?: string
  event_type: string
  event_data?: Record<string, any>
  user_agent?: string
  ip_address?: string
}): Promise<FormAnalytics> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('form_analytics')
      .insert([{
        ...analyticsData,
        created_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Error tracking form analytics:', error)
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Failed to track form analytics:', error)
    throw error
  }
}

// Get treatment by ID
export async function getTreatmentById(id: string): Promise<Treatment | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(name, color)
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
      .select()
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
      .select()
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

// Get treatment categories
export async function getTreatmentCategories(): Promise<TreatmentCategory[]> {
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
    return []
  }
}

// Create treatment category
export async function createTreatmentCategory(categoryData: Partial<TreatmentCategory>): Promise<TreatmentCategory> {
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

// Get client profiles
export async function getClientProfiles(): Promise<ClientProfile[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .select('*')
      .eq('is_active', true)
      .order('last_name', { ascending: true })
    
    if (error) {
      console.error('Error fetching client profiles:', error)
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Failed to fetch client profiles:', error)
    return []
  }
}

// Update client profile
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

// Soft delete client
export async function deleteClient(id: string): Promise<void> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('client_profiles')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
    
    if (error) {
      console.error('Error deleting client:', error)
      throw error
    }
  } catch (error) {
    console.error('Failed to delete client:', error)
    throw error
  }
}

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

// Soft delete treatment addon
export async function deleteTreatmentAddon(id: string): Promise<void> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('treatment_addons')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
    
    if (error) {
      console.error('Error deleting treatment addon:', error)
      throw error
    }
  } catch (error) {
    console.error('Failed to delete treatment addon:', error)
    throw error
  }
}
