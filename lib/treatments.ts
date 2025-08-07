import { createServiceRoleClient, testDatabaseConnection } from './supabase'

export interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  category_id?: string
  treatment_categories?: string
  is_active: boolean
  requires_consent: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color?: string
  }
  location_settings?: {
    location_id: string;
    location_name?: string;
    is_available: boolean;
    custom_price?: number;
    price_adjustment: number;
    location?: {
      id: string;
      name: string;
    }
  }[]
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
  category?: string
  created_at?: string
  updated_at?: string
}

export interface ClientProfile {
  id: string
  first_name: string
  last_name: string
  email: string
  phone?: string
  date_of_birth?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  preferred_communication?: string
  marketing_consent?: boolean
  created_at?: string
  updated_at?: string
}

export interface FirstVisitFormData {
  first_name: string
  last_name: string
  email: string
  phone?: string
  date_of_birth?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  preferred_communication?: string
  marketing_consent?: boolean
  location_id?: string
  preferred_treatment?: string
  how_did_you_hear?: string
  special_requests?: string
}

// Mock data for fallback
const mockTreatments: Treatment[] = [
  {
    id: '1',
    name: 'Swedish Massage',
    description: 'Relaxing full body massage',
    base_price: 120.00,
    duration: 60,
    category_id: '1',
    treatment_categories: '1',
    is_active: true,
    requires_consent: false,
    consent_required: false,
    consent_text: '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: {
      id: '1',
      name: 'Massage',
      color: '#3B82F6'
    }
  },
  {
    id: '2',
    name: 'Deep Tissue Massage',
    description: 'Therapeutic deep tissue massage',
    base_price: 150.00,
    duration: 90,
    category_id: '1',
    treatment_categories: '1',
    is_active: true,
    requires_consent: true,
    consent_required: true,
    consent_text: 'This treatment may cause some discomfort. Please inform your therapist if you experience any pain.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: {
      id: '1',
      name: 'Massage',
      color: '#3B82F6'
    }
  },
  {
    id: '3',
    name: 'European Facial',
    description: 'Classic European facial treatment',
    base_price: 95.00,
    duration: 75,
    category_id: '2',
    treatment_categories: '2',
    is_active: true,
    requires_consent: false,
    consent_required: false,
    consent_text: '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: {
      id: '2',
      name: 'Facial',
      color: '#10B981'
    }
  }
]

const mockCategories: TreatmentCategory[] = [
  {
    id: '1',
    name: 'Massage',
    description: 'Various massage treatments',
    color: '#3B82F6',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: '2',
    name: 'Facial',
    description: 'Facial treatments and skincare',
    color: '#10B981',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: '3',
    name: 'Body Treatment',
    description: 'Body wraps and scrubs',
    color: '#F59E0B',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

const mockTreatmentAddons: TreatmentAddon[] = [
  {
    id: '1',
    name: 'Aromatherapy Enhancement',
    description: 'Add essential oils to enhance relaxation',
    price: 15,
    duration: 0,
    is_active: true,
    category: 'Enhancement'
  },
  {
    id: '2',
    name: 'Hot Towel Treatment',
    description: 'Warm towel application for ultimate comfort',
    price: 10,
    duration: 5,
    is_active: true,
    category: 'Comfort'
  },
  {
    id: '3',
    name: 'Scalp Massage',
    description: 'Relaxing scalp massage to complete your treatment',
    price: 20,
    duration: 10,
    is_active: true,
    category: 'Massage'
  }
]

const mockClients: ClientProfile[] = [
  {
    id: '1',
    first_name: 'Sarah',
    last_name: 'Johnson',
    email: 'sarah.johnson@email.com',
    phone: '(555) 123-4567',
    date_of_birth: '1985-03-15',
    emergency_contact_name: 'John Johnson',
    emergency_contact_phone: '(555) 123-4568',
    medical_conditions: 'None',
    allergies: 'Shellfish',
    medications: 'None',
    preferred_communication: 'email',
    marketing_consent: true,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  },
  {
    id: '2',
    first_name: 'Michael',
    last_name: 'Chen',
    email: 'michael.chen@email.com',
    phone: '(555) 234-5678',
    date_of_birth: '1990-07-22',
    emergency_contact_name: 'Lisa Chen',
    emergency_contact_phone: '(555) 234-5679',
    medical_conditions: 'High blood pressure',
    allergies: 'None',
    medications: 'Lisinopril',
    preferred_communication: 'phone',
    marketing_consent: false,
    created_at: '2024-01-16T14:30:00Z',
    updated_at: '2024-01-16T14:30:00Z'
  }
]

// Helper function to manually join treatments with categories
async function enrichTreatmentsWithCategories(treatments: any[]): Promise<Treatment[]> {
  if (!treatments || treatments.length === 0) {
    return []
  }
  
  try {
    const supabase = createServiceRoleClient()
    
    // Get unique category IDs
    const categoryIds = [...new Set(treatments.map(t => t.category_id).filter(Boolean))]
    
    let categoriesMap: Record<string, any> = {}
    
    if (categoryIds.length > 0) {
      const { data: categories } = await supabase
        .from('treatment_categories')
        .select('id, name, color, description')
        .in('id', categoryIds)
      
      categoriesMap = (categories || []).reduce((acc, cat) => {
        acc[cat.id] = cat
        return acc
      }, {} as Record<string, any>)
    }
    
    // Enrich treatments with category data
    return treatments.map(treatment => ({
      ...treatment,
      treatment_categories: treatment.category_id || '',
      consent_required: treatment.requires_consent || false,
      category: treatment.category_id ? categoriesMap[treatment.category_id] : null
    }))
    
  } catch (error) {
    console.error('❌ [LIB] Error enriching treatments with categories:', error)
    // Return treatments without category enrichment
    return treatments.map(treatment => ({
      ...treatment,
      treatment_categories: treatment.category_id || '',
      consent_required: treatment.requires_consent || false,
      category: null
    }))
  }
}

// Get all treatments - REQUIRED EXPORT
export async function getTreatments(): Promise<{
  success: boolean
  treatments: Treatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Getting treatments...')
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ [LIB] Database unavailable, using mock data')
      return {
        success: true,
        treatments: mockTreatments,
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    // Query treatments without embedded relationships to avoid conflicts
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        category_id,
        is_active,
        requires_consent,
        consent_text,
        created_at,
        updated_at
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('❌ [LIB] Database error fetching treatments:', error)
      return {
        success: true,
        treatments: mockTreatments,
        source: 'mock',
        error: error.message
      }
    }
    
    // Manually enrich with category data
    const enrichedTreatments = await enrichTreatmentsWithCategories(data || [])
    
    console.log(`✅ [LIB] Found ${enrichedTreatments.length} treatments from database`)
    
    return {
      success: true,
      treatments: enrichedTreatments,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error fetching treatments:', error)
    return {
      success: true,
      treatments: mockTreatments,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Alias for backward compatibility - REQUIRED EXPORT
export const getAllTreatments = getTreatments

// Get treatment categories - REQUIRED EXPORT
export async function getTreatmentCategories(): Promise<{
  success: boolean
  categories: TreatmentCategory[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Getting treatment categories...')
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ [LIB] Database unavailable, using mock categories')
      return {
        success: true,
        categories: mockCategories,
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatment_categories')
      .select('*')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('❌ [LIB] Database error fetching categories:', error)
      return {
        success: true,
        categories: mockCategories,
        source: 'mock',
        error: error.message
      }
    }
    
    console.log(`✅ [LIB] Found ${data?.length || 0} categories from database`)
    
    return {
      success: true,
      categories: data || [],
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error fetching categories:', error)
    return {
      success: true,
      categories: mockCategories,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment addons - REQUIRED EXPORT
export async function getTreatmentAddons(): Promise<{
  success: boolean
  addons: TreatmentAddon[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Getting treatment addons...')
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ [LIB] Database unavailable, using mock addons')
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
      console.error('❌ [LIB] Database error fetching addons:', error)
      return {
        success: true,
        addons: mockTreatmentAddons,
        source: 'mock',
        error: error.message
      }
    }
    
    console.log(`✅ [LIB] Found ${data?.length || 0} addons from database`)
    
    return {
      success: true,
      addons: data || [],
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error fetching addons:', error)
    return {
      success: true,
      addons: mockTreatmentAddons,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Alias for backward compatibility - REQUIRED EXPORT
export const getAllTreatmentAddons = getTreatmentAddons

// Get treatment by ID
export async function getTreatmentById(id: string): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Getting treatment by ID:', id)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ [LIB] Database unavailable, checking mock data')
      const mockTreatment = mockTreatments.find(t => t.id === id)
      return {
        success: !!mockTreatment,
        treatment: mockTreatment,
        source: 'mock',
        error: mockTreatment ? undefined : 'Treatment not found in mock data'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        category_id,
        is_active,
        requires_consent,
        consent_text,
        created_at,
        updated_at
      `)
      .eq('id', id)
      .single()
    
    if (error) {
      console.error('❌ [LIB] Database error fetching treatment:', error)
      return {
        success: false,
        source: 'database',
        error: error.message
      }
    }
    
    // Enrich with category data
    const enrichedTreatments = await enrichTreatmentsWithCategories([data])
    const enrichedTreatment = enrichedTreatments[0]
    
    console.log('✅ [LIB] Treatment found:', enrichedTreatment.name)
    
    return {
      success: true,
      treatment: enrichedTreatment,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error fetching treatment by ID:', error)
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create treatment
export async function createTreatment(treatmentData: Partial<Treatment>): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Creating treatment:', treatmentData.name)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.error('❌ [LIB] Database unavailable for create operation')
      return {
        success: false,
        source: 'error',
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .insert({
        name: treatmentData.name,
        description: treatmentData.description || '',
        base_price: treatmentData.base_price,
        duration: treatmentData.duration,
        category_id: treatmentData.category_id,
        is_active: treatmentData.is_active !== false,
        requires_consent: treatmentData.requires_consent || false,
        consent_text: treatmentData.consent_text || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        category_id,
        is_active,
        requires_consent,
        consent_text,
        created_at,
        updated_at
      `)
      .single()
    
    if (error) {
      console.error('❌ [LIB] Database error creating treatment:', error)
      return {
        success: false,
        source: 'database',
        error: error.message
      }
    }
    
    // Enrich with category data
    const enrichedTreatments = await enrichTreatmentsWithCategories([data])
    const enrichedTreatment = enrichedTreatments[0]
    
    console.log('✅ [LIB] Treatment created successfully:', enrichedTreatment.name)
    
    return {
      success: true,
      treatment: enrichedTreatment,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error creating treatment:', error)
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update treatment
export async function updateTreatment(id: string, updateData: Partial<Treatment>): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Updating treatment:', id)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.error('❌ [LIB] Database unavailable for update operation')
      return {
        success: false,
        source: 'error',
        error: 'Database connection unavailable'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    // Prepare the update data
    const dbUpdateData: any = {
      updated_at: new Date().toISOString(),
    }
    
    if (updateData.name !== undefined) dbUpdateData.name = updateData.name
    if (updateData.description !== undefined) dbUpdateData.description = updateData.description
    if (updateData.base_price !== undefined) dbUpdateData.base_price = updateData.base_price
    if (updateData.duration !== undefined) dbUpdateData.duration = updateData.duration
    if (updateData.category_id !== undefined) dbUpdateData.category_id = updateData.category_id
    if (updateData.is_active !== undefined) dbUpdateData.is_active = updateData.is_active
    if (updateData.requires_consent !== undefined) dbUpdateData.requires_consent = updateData.requires_consent
    if (updateData.consent_text !== undefined) dbUpdateData.consent_text = updateData.consent_text
    
    console.log('🔄 [LIB] Update data:', dbUpdateData)
    
    const { data, error } = await supabase
      .from('treatments')
      .update(dbUpdateData)
      .eq('id', id)
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        category_id,
        is_active,
        requires_consent,
        consent_text,
        created_at,
        updated_at
      `)
      .single()
    
    if (error) {
      console.error('❌ [LIB] Database error updating treatment:', error)
      return {
        success: false,
        source: 'database',
        error: error.message
      }
    }
    
    if (!data) {
      console.error('❌ [LIB] No data returned from update operation')
      return {
        success: false,
        source: 'database',
        error: 'No data returned from update operation'
      }
    }
    
    // Enrich with category data
    const enrichedTreatments = await enrichTreatmentsWithCategories([data])
    const enrichedTreatment = enrichedTreatments[0]
    
    console.log('✅ [LIB] Treatment updated successfully:', enrichedTreatment.name)
    
    return {
      success: true,
      treatment: enrichedTreatment,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error updating treatment:', error)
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
    console.log('🔍 [LIB] Deleting treatment:', id)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.error('❌ [LIB] Database unavailable for delete operation')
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
      console.error('❌ [LIB] Database error deleting treatment:', error)
      return {
        success: false,
        source: 'database',
        error: error.message
      }
    }
    
    console.log('✅ [LIB] Treatment soft deleted successfully')
    
    return {
      success: true,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error deleting treatment:', error)
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Find client by email or phone - REQUIRED EXPORT
export async function findClient(searchTerm: string): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Finding client:', searchTerm)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ [LIB] Database unavailable, checking mock data')
      const mockClient = mockClients.find(c => 
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone?.includes(searchTerm) ||
        `${c.first_name} ${c.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
      )
      return {
        success: !!mockClient,
        client: mockClient,
        source: 'mock',
        error: mockClient ? undefined : 'Client not found in mock data'
      }
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('client_profiles')
      .select('*')
      .or(`email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%`)
      .single()
    
    if (error) {
      console.error('❌ [LIB] Database error finding client:', error)
      const mockClient = mockClients.find(c => 
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone?.includes(searchTerm) ||
        `${c.first_name} ${c.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
      )
      return {
        success: !!mockClient,
        client: mockClient,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }
    
    console.log('✅ [LIB] Client found in database')
    return {
      success: true,
      client: data,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error finding client:', error)
    const mockClient = mockClients.find(c => 
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone?.includes(searchTerm) ||
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
    )
    return {
      success: !!mockClient,
      client: mockClient,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create client - REQUIRED EXPORT
export async function createClient(clientData: Omit<ClientProfile, 'id' | 'created_at' | 'updated_at'>): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Creating client:', clientData.email)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ [LIB] Database unavailable, creating mock client')
      // Create mock client
      const mockClient: ClientProfile = {
        id: `mock-${Date.now()}`,
        ...clientData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      
      return {
        success: true,
        client: mockClient,
        source: 'mock'
      }
    }
    
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('client_profiles')
      .insert({
        ...clientData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select('*')
      .single()
    
    if (error) {
      console.error('❌ [LIB] Database error creating client:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }
    
    console.log('✅ [LIB] Client created in database')
    return {
      success: true,
      client: data,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error creating client:', error)
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create first visit form - REQUIRED EXPORT
export async function createFirstVisitForm(formData: FirstVisitFormData): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Creating first visit form:', formData.email)
    
    // Extract client data from form data
    const clientData: Omit<ClientProfile, 'id' | 'created_at' | 'updated_at'> = {
      first_name: formData.first_name,
      last_name: formData.last_name,
      email: formData.email,
      phone: formData.phone,
      date_of_birth: formData.date_of_birth,
      emergency_contact_name: formData.emergency_contact_name,
      emergency_contact_phone: formData.emergency_contact_phone,
      medical_conditions: formData.medical_conditions,
      allergies: formData.allergies,
      medications: formData.medications,
      preferred_communication: formData.preferred_communication,
      marketing_consent: formData.marketing_consent
    }
    
    return await createClient(clientData)
    
  } catch (error) {
    console.error('❌ [LIB] Error creating first visit form:', error)
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create location-specific first visit form - REQUIRED EXPORT
export async function createLocationFirstVisitForm(formData: FirstVisitFormData & { location_id: string }): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Creating location first visit form:', formData.email, 'for location:', formData.location_id)
    
    // For now, just create the client - location-specific logic can be added later
    return await createFirstVisitForm(formData)
    
  } catch (error) {
    console.error('❌ [LIB] Error creating location first visit form:', error)
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Track form analytics - REQUIRED EXPORT
export async function trackFormAnalytics(data: {
  form_type: string
  location_id?: string
  completion_time?: number
  source?: string
}): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Tracking form analytics:', data)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.log('📊 [MOCK] Form analytics tracked:', data)
      return {
        success: true,
        source: 'mock'
      }
    }
    
    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from('form_analytics')
      .insert({
        ...data,
        created_at: new Date().toISOString()
      })
    
    if (error) {
      console.error('❌ [LIB] Database error tracking analytics:', error)
      return {
        success: true, // Don't fail the form submission if analytics fails
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }
    
    console.log('✅ [LIB] Form analytics tracked in database')
    return {
      success: true,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error tracking form analytics:', error)
    return {
      success: true, // Don't fail the form submission if analytics fails
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Search treatments
export async function searchTreatments(query: string): Promise<{
  success: boolean
  treatments: Treatment[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Searching treatments:', query)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const filteredTreatments = mockTreatments.filter(treatment =>
        treatment.name.toLowerCase().includes(query.toLowerCase()) ||
        treatment.description?.toLowerCase().includes(query.toLowerCase())
      )
      return {
        success: true,
        treatments: filteredTreatments,
        source: 'mock'
      }
    }
    
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        category_id,
        is_active,
        requires_consent,
        consent_text,
        created_at,
        updated_at
      `)
      .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
      .order('name')
    
    if (error) {
      console.error('❌ [LIB] Database error searching treatments:', error)
      const filteredTreatments = mockTreatments.filter(treatment =>
        treatment.name.toLowerCase().includes(query.toLowerCase()) ||
        treatment.description?.toLowerCase().includes(query.toLowerCase())
      )
      return {
        success: true,
        treatments: filteredTreatments,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }
    
    // Enrich with category data
    const enrichedTreatments = await enrichTreatmentsWithCategories(data || [])
    
    console.log('✅ [LIB] Treatments searched in database:', enrichedTreatments.length)
    return {
      success: true,
      treatments: enrichedTreatments,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error searching treatments:', error)
    const filteredTreatments = mockTreatments.filter(treatment =>
      treatment.name.toLowerCase().includes(query.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(query.toLowerCase())
    )
    return {
      success: true,
      treatments: filteredTreatments,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment statistics
export async function getTreatmentStats(): Promise<{
  success: boolean
  stats?: {
    total: number
    active: number
    inactive: number
    averagePrice: number
    averageDuration: number
    byCategory: Record<string, number>
  }
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] Getting treatment stats')
    
    const treatmentsResult = await getTreatments()
    if (!treatmentsResult.success || !treatmentsResult.treatments) {
      return {
        success: false,
        source: treatmentsResult.source,
        error: treatmentsResult.error || 'Failed to fetch treatments for stats'
      }
    }
    
    const treatments = treatmentsResult.treatments
    const total = treatments.length
    const active = treatments.filter(t => t.is_active).length
    const inactive = total - active
    const averagePrice = treatments.reduce((sum, t) => sum + t.base_price, 0) / total
    const averageDuration = treatments.reduce((sum, t) => sum + t.duration, 0) / total
    
    const byCategory: Record<string, number> = {}
    treatments.forEach(treatment => {
      const categoryName = treatment.category?.name || 'Uncategorized'
      byCategory[categoryName] = (byCategory[categoryName] || 0) + 1
    })
    
    const stats = {
      total,
      active,
      inactive,
      averagePrice: Math.round(averagePrice * 100) / 100,
      averageDuration: Math.round(averageDuration),
      byCategory
    }
    
    console.log('✅ [LIB] Treatment stats calculated:', stats)
    return {
      success: true,
      stats,
      source: treatmentsResult.source
    }
    
  } catch (error) {
    console.error('❌ [LIB] Error getting treatment stats:', error)
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
