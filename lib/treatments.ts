import { createServiceRoleClient, testDatabaseConnection } from './supabase'

export interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  category_id?: string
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
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  preferred_communication: 'email' | 'phone' | 'text'
  marketing_consent: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface FirstVisitForm {
  id: string
  client_id: string
  location_id: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  preferred_treatments?: string
  how_did_you_hear?: string
  goals?: string
  created_at: string
}

// Mock data for fallback
const mockTreatmentCategories: TreatmentCategory[] = [
  {
    id: 'mock-cat-1',
    name: 'Facial Treatments',
    description: 'Various facial care and rejuvenation treatments',
    color: '#10B981',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-cat-2',
    name: 'Body Treatments',
    description: 'Full body wellness and therapeutic treatments',
    color: '#3B82F6',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-cat-3',
    name: 'Massage Therapy',
    description: 'Relaxation and therapeutic massage services',
    color: '#8B5CF6',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-cat-4',
    name: 'Wellness Services',
    description: 'Holistic wellness and health services',
    color: '#F59E0B',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

const mockTreatments: Treatment[] = [
  {
    id: 'mock-1',
    name: 'Classic European Facial',
    description: 'A traditional facial treatment with cleansing, exfoliation, and moisturizing',
    base_price: 85.00,
    duration: 60,
    category_id: 'mock-cat-1',
    requires_consent: false,
    consent_text: '',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    treatment_categories: 'mock-cat-1',
    consent_required: false,
    location_settings: [
      {
        location_id: 'mock-loc-1',
        location_name: 'Downtown Spa',
        is_available: true,
        custom_price: 90.00,
        price_adjustment: 5.00
      }
    ]
  },
  {
    id: 'mock-2',
    name: 'Anti-Aging Facial',
    description: 'Advanced facial treatment targeting signs of aging with specialized serums',
    base_price: 120.00,
    duration: 75,
    category_id: 'mock-cat-1',
    requires_consent: false,
    consent_text: '',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    treatment_categories: 'mock-cat-1',
    consent_required: false,
    location_settings: [
      {
        location_id: 'mock-loc-1',
        location_name: 'Downtown Spa',
        is_available: true,
        price_adjustment: 0
      }
    ]
  },
  {
    id: 'mock-3',
    name: 'Deep Tissue Massage',
    description: 'Therapeutic massage targeting deep muscle tension and knots',
    base_price: 95.00,
    duration: 60,
    category_id: 'mock-cat-3',
    requires_consent: false,
    consent_text: '',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    treatment_categories: 'mock-cat-3',
    consent_required: false,
    location_settings: [
      {
        location_id: 'mock-loc-1',
        location_name: 'Downtown Spa',
        is_available: true,
        custom_price: 85.00,
        price_adjustment: -10.00
      }
    ]
  }
]

const mockTreatmentAddons: TreatmentAddon[] = [
  {
    id: 'addon-1',
    name: 'Aromatherapy Enhancement',
    description: 'Add essential oils to enhance relaxation',
    price: 15.00,
    duration: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'addon-2',
    name: 'Hot Stone Addition',
    description: 'Add heated stones for deeper muscle relaxation',
    price: 25.00,
    duration: 15,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

export async function getTreatments(): Promise<{
  success: boolean
  treatments: Treatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      console.warn('⚠️ Treatments database unavailable, using mock data')
      return {
        success: true,
        treatments: mockTreatments,
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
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
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching treatments:', error)
      return {
        success: true,
        treatments: mockTreatments,
        source: 'mock',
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
      success: true,
      treatments: mockTreatments,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getAllTreatments(): Promise<{
  success: boolean
  treatments: Treatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  return getTreatments()
}

export async function getTreatmentCategories(): Promise<{
  success: boolean
  categories: TreatmentCategory[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      console.warn('⚠️ Treatment categories database unavailable, using mock data')
      return {
        success: true,
        categories: mockTreatmentCategories,
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatment_categories')
      .select('*')
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching treatment categories:', error)
      return {
        success: true,
        categories: mockTreatmentCategories,
        source: 'mock',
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
      success: true,
      categories: mockTreatmentCategories,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getTreatmentAddons(): Promise<{
  success: boolean
  addons: TreatmentAddon[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return {
        success: true,
        addons: mockTreatmentAddons,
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
      console.error('❌ Database error fetching treatment addons:', error)
      return {
        success: true,
        addons: mockTreatmentAddons,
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
    console.error('❌ Error in getTreatmentAddons:', error)
    
    return {
      success: true,
      addons: mockTreatmentAddons,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getAllTreatmentAddons(): Promise<{
  success: boolean
  addons: TreatmentAddon[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  return getTreatmentAddons()
}

export async function findClient(email: string): Promise<{
  success: boolean
  client?: Client
  error?: string
}> {
  try {
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .select('*')
      .eq('email', email)
      .single()
    
    if (error && error.code !== 'PGRST116') {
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

export async function createClient(clientData: Partial<Client>): Promise<{
  success: boolean
  client?: Client
  error?: string
}> {
  try {
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .insert(clientData)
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

export async function createFirstVisitForm(formData: Partial<FirstVisitForm>): Promise<{
  success: boolean
  form?: FirstVisitForm
  error?: string
}> {
  try {
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('first_visit_forms')
      .insert(formData)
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

export async function createLocationFirstVisitForm(formData: Partial<FirstVisitForm>): Promise<{
  success: boolean
  form?: FirstVisitForm
  error?: string
}> {
  return createFirstVisitForm(formData)
}

export async function trackFormAnalytics(data: {
  form_type: string
  location_id?: string
  completion_time?: number
  source?: string
}): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createServiceRoleClient()
    
    const { error } = await supabase
      .from('form_analytics')
      .insert({
        ...data,
        created_at: new Date().toISOString()
      })
    
    if (error) {
      console.error('Analytics tracking error:', error)
      // Don't fail the main operation if analytics fails
    }
    
    return { success: true }
    
  } catch (error) {
    console.error('Analytics tracking error:', error)
    return { success: true } // Don't fail the main operation
  }
}

export async function createTreatment(treatmentData: Partial<Treatment>): Promise<{
  success: boolean
  treatment?: Treatment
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
      .from('treatments')
      .insert(treatmentData)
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

export async function updateTreatment(id: string, updates: Partial<Treatment>): Promise<{
  success: boolean
  treatment?: Treatment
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
      .from('treatments')
      .update({ ...updates, updated_at: new Date().toISOString() })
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

export async function deleteTreatment(id: string): Promise<{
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
