import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'

export interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  treatment_categories: string
  category_id?: string
  is_active: boolean
  consent_required: boolean
  consent_text?: string
  created_at?: string
  updated_at?: string
  category?: {
    id: string
    name: string
    color: string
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
  color: string
  description?: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface CreateTreatmentData {
  name: string
  description?: string
  base_price: number
  duration: number
  category_id?: string
  is_active?: boolean
  requires_consent?: boolean
  consent_text?: string
}

export interface UpdateTreatmentData {
  name?: string
  description?: string
  base_price?: number
  duration?: number
  category_id?: string
  is_active?: boolean
  requires_consent?: boolean
  consent_text?: string
  treatment_categories?: string
  consent_required?: boolean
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
const mockCategories: TreatmentCategory[] = [
  { id: '1', name: 'Facial Treatments', color: '#E3F2FD', description: 'Rejuvenating facial services', is_active: true },
  { id: '2', name: 'Body Treatments', color: '#F3E5F5', description: 'Full body wellness treatments', is_active: true },
  { id: '3', name: 'Massage Therapy', color: '#E8F5E8', description: 'Therapeutic massage services', is_active: true },
  { id: '4', name: 'Wellness Services', color: '#FFF3E0', description: 'Holistic wellness treatments', is_active: true },
  { id: '5', name: 'Beauty Services', color: '#FCE4EC', description: 'Beauty enhancement services', is_active: true },
]

const mockTreatments: Treatment[] = [
  {
    id: '1',
    name: 'Classic European Facial',
    description: 'A traditional facial with cleansing, exfoliation, and moisturizing',
    base_price: 85,
    duration: 60,
    treatment_categories: '1',
    category_id: '1',
    is_active: true,
    consent_required: false,
    consent_text: '',
    category: mockCategories[0]
  },
  {
    id: '2',
    name: 'Deep Tissue Massage',
    description: 'Therapeutic massage targeting muscle tension and knots',
    base_price: 120,
    duration: 90,
    treatment_categories: '3',
    category_id: '3',
    is_active: true,
    consent_required: false,
    consent_text: '',
    category: mockCategories[2]
  },
  {
    id: '3',
    name: 'Hot Stone Therapy',
    description: 'Relaxing massage using heated volcanic stones',
    base_price: 140,
    duration: 75,
    treatment_categories: '3',
    category_id: '3',
    is_active: true,
    consent_required: false,
    consent_text: '',
    category: mockCategories[2]
  },
  {
    id: '4',
    name: 'Body Wrap Treatment',
    description: 'Detoxifying body wrap with natural ingredients',
    base_price: 95,
    duration: 60,
    treatment_categories: '2',
    category_id: '2',
    is_active: true,
    consent_required: false,
    consent_text: '',
    category: mockCategories[1]
  },
  {
    id: '5',
    name: 'Microdermabrasion',
    description: 'Advanced exfoliation treatment for skin renewal',
    base_price: 110,
    duration: 45,
    treatment_categories: '1',
    category_id: '1',
    is_active: true,
    consent_required: true,
    consent_text: '',
    category: mockCategories[0]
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
  },
  {
    id: '4',
    name: 'Eye Treatment',
    description: 'Specialized treatment for the delicate eye area',
    price: 25,
    duration: 15,
    is_active: true,
    category: 'Facial'
  },
  {
    id: '5',
    name: 'Paraffin Hand Treatment',
    description: 'Moisturizing paraffin treatment for hands',
    price: 18,
    duration: 10,
    is_active: true,
    category: 'Hand Care'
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

// Get all treatments - REQUIRED EXPORT
export async function getTreatments(): Promise<{
  success: boolean
  treatments?: Treatment[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] getTreatments called')

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock data:', connectionTest.error)
      return {
        success: true,
        treatments: mockTreatments,
        source: 'mock'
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
        location_settings:location_treatments(
          location_id,
          is_available:is_active,
          custom_price:price,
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
        error: `Database error: ${error.message}`
      }
    }

    // Map the data to ensure proper structure
    const mappedTreatments = (data || []).map(treatment => ({
      ...treatment,
      treatment_categories: treatment.category_id || treatment.treatment_categories || '',
      consent_required: treatment.requires_consent || treatment.consent_required || false,
      location_settings: (treatment.location_settings || []).map(ls => ({
        location_id: ls.location_id,
        location_name: ls.location?.name,
        is_available: ls.is_available,
        custom_price: ls.custom_price,
        price_adjustment: ls.price_adjustment || 0,
        location: ls.location
      }))
    }))

    console.log('✅ [LIB] Treatments fetched from database:', mappedTreatments.length)
    return {
      success: true,
      treatments: mappedTreatments,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in getTreatments:', error)
    return {
      success: true,
      treatments: mockTreatments,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Alias for backward compatibility
export const getAllTreatments = getTreatments

// Get treatment categories - REQUIRED EXPORT
export async function getTreatmentCategories(): Promise<{
  success: boolean
  categories?: TreatmentCategory[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] getTreatmentCategories called')

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock categories')
      return {
        success: true,
        categories: mockCategories,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_categories')
      .select('*')
      .order('name')

    if (error) {
      console.error('❌ Database error fetching categories:', error)
      return {
        success: true,
        categories: mockCategories,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [LIB] Categories fetched from database:', data?.length)
    return {
      success: true,
      categories: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in getTreatmentCategories:', error)
    return {
      success: true,
      categories: mockCategories,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment addons
export async function getTreatmentAddons(): Promise<{
  success: boolean
  addons?: TreatmentAddon[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] getTreatmentAddons called')

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock addons')
      return {
        success: true,
        addons: mockTreatmentAddons,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .order('name')

    if (error) {
      console.error('❌ Database error fetching addons:', error)
      return {
        success: true,
        addons: mockTreatmentAddons,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [LIB] Treatment addons fetched from database:', data?.length)
    return {
      success: true,
      addons: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in getTreatmentAddons:', error)
    return {
      success: true,
      addons: mockTreatmentAddons,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Alias for backward compatibility
export const getAllTreatmentAddons = getTreatmentAddons

// Get treatment by ID
export async function getTreatmentById(id: string): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] getTreatmentById called with:', id)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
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
        *,
        category:treatment_categories(
          id,
          name,
          color
        ),
        location_settings:location_treatments(
          location_id,
          is_available:is_active,
          custom_price:price,
          price_adjustment,
          location:locations(
            id,
            name
          )
        )
      `)
      .eq('id', id)
      .single()

    if (error) {
      console.error('❌ Database error fetching treatment:', error)
      const mockTreatment = mockTreatments.find(t => t.id === id)
      return {
        success: !!mockTreatment,
        treatment: mockTreatment,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [LIB] Treatment fetched from database')
    return {
      success: true,
      treatment: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in getTreatmentById:', error)
    const mockTreatment = mockTreatments.find(t => t.id === id)
    return {
      success: !!mockTreatment,
      treatment: mockTreatment,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create treatment
export async function createTreatment(treatmentData: CreateTreatmentData): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] createTreatment called with:', treatmentData.name)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, creating mock treatment')
      // Create mock treatment
      const mockTreatment: Treatment = {
        id: `mock-${Date.now()}`,
        name: treatmentData.name,
        description: treatmentData.description || '',
        base_price: treatmentData.base_price,
        duration: treatmentData.duration,
        treatment_categories: treatmentData.category_id || '',
        category_id: treatmentData.category_id,
        is_active: treatmentData.is_active ?? true,
        consent_required: treatmentData.requires_consent ?? false,
        consent_text: treatmentData.consent_text || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        category: treatmentData.category_id ? mockCategories.find(c => c.id === treatmentData.category_id) : undefined
      }
      
      return {
        success: true,
        treatment: mockTreatment,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    
    // Prepare data for database insertion
    const dbData = {
      name: treatmentData.name,
      description: treatmentData.description || '',
      base_price: treatmentData.base_price,
      duration: treatmentData.duration,
      category_id: treatmentData.category_id || null,
      is_active: treatmentData.is_active ?? true,
      requires_consent: treatmentData.requires_consent ?? false,
      consent_text: treatmentData.consent_text || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    
    console.log('🔄 [LIB] Inserting treatment into database:', dbData)
    
    const { data, error } = await supabase
      .from('treatments')
      .insert(dbData)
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
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    // Map the response data
    const mappedTreatment = {
      ...data,
      treatment_categories: data.category_id || '',
      consent_required: data.requires_consent || false,
    }

    console.log('✅ [LIB] Treatment created in database:', mappedTreatment.name)
    return {
      success: true,
      treatment: mappedTreatment,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in createTreatment:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update treatment
export async function updateTreatment(
  id: string,
  updates: UpdateTreatmentData
): Promise<{
  success: boolean
  treatment?: Treatment
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] updateTreatment called with:', { id, updates })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, cannot update treatment')
      return {
        success: false,
        source: 'mock',
        error: 'Cannot update treatment: database not available'
      }
    }

    // Map frontend field names to database field names
    const dbUpdates: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) dbUpdates.name = updates.name
    if (updates.description !== undefined) dbUpdates.description = updates.description
    if (updates.base_price !== undefined) dbUpdates.base_price = updates.base_price
    if (updates.duration !== undefined) dbUpdates.duration = updates.duration
    if (updates.category_id !== undefined) dbUpdates.category_id = updates.category_id
    if (updates.treatment_categories !== undefined) dbUpdates.category_id = updates.treatment_categories
    if (updates.is_active !== undefined) dbUpdates.is_active = updates.is_active
    if (updates.requires_consent !== undefined) dbUpdates.requires_consent = updates.requires_consent
    if (updates.consent_required !== undefined) dbUpdates.requires_consent = updates.consent_required
    if (updates.consent_text !== undefined) dbUpdates.consent_text = updates.consent_text

    console.log('🔄 [LIB] Updating treatment in database:', dbUpdates)

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatments')
      .update(dbUpdates)
      .eq('id', id)
      .select(`
        *,
        category:treatment_categories(
          id,
          name,
          color
        ),
        location_settings:location_treatments(
          location_id,
          is_available:is_active,
          custom_price:price,
          price_adjustment,
          location:locations(
            id,
            name
          )
        )
      `)
      .single()

    if (error) {
      console.error('❌ Database error updating treatment:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    // Map the response data
    const mappedTreatment = {
      ...data,
      treatment_categories: data.category_id || '',
      consent_required: data.requires_consent || false,
      location_settings: (data.location_settings || []).map(ls => ({
        location_id: ls.location_id,
        location_name: ls.location?.name,
        is_available: ls.is_available,
        custom_price: ls.custom_price,
        price_adjustment: ls.price_adjustment || 0,
        location: ls.location
      }))
    }

    console.log('✅ [LIB] Treatment updated in database:', mappedTreatment.name)
    return {
      success: true,
      treatment: mappedTreatment,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in updateTreatment:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Delete treatment (soft delete)
export async function deleteTreatment(id: string): Promise<{
  success: boolean
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] deleteTreatment called with:', id)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, cannot delete treatment')
      return {
        success: false,
        source: 'mock',
        error: 'Cannot delete treatment: database not available'
      }
    }

    // Perform soft delete by setting is_active = false
    const result = await updateTreatment(id, { is_active: false })
    
    if (!result.success) {
      return {
        success: false,
        source: result.source,
        error: result.error
      }
    }

    console.log('✅ [LIB] Treatment soft deleted from database')
    return {
      success: true,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in deleteTreatment:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Search treatments
export async function searchTreatments(query: string): Promise<{
  success: boolean
  treatments?: Treatment[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] searchTreatments called with:', query)

    // Test database connection first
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
        *,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
      .order('name')

    if (error) {
      console.error('❌ Database error searching treatments:', error)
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

    console.log('✅ [LIB] Treatments searched in database:', data?.length)
    return {
      success: true,
      treatments: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [LIB] Error in searchTreatments:', error)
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
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] getTreatmentStats called')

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
    console.error('❌ [LIB] Error in getTreatmentStats:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Find client by email or phone
export async function findClient(searchTerm: string): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] findClient called with:', searchTerm)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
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
      console.error('❌ Database error finding client:', error)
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
    console.error('❌ [LIB] Error in findClient:', error)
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

// Create client
export async function createClient(clientData: Omit<ClientProfile, 'id' | 'created_at' | 'updated_at'>): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] createClient called with:', clientData.email)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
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
      console.error('❌ Database error creating client:', error)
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
    console.error('❌ [LIB] Error in createClient:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create first visit form
export async function createFirstVisitForm(formData: FirstVisitFormData): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] createFirstVisitForm called with:', formData.email)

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
    console.error('❌ [LIB] Error in createFirstVisitForm:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create location-specific first visit form
export async function createLocationFirstVisitForm(formData: FirstVisitFormData & { location_id: string }): Promise<{
  success: boolean
  client?: ClientProfile
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] createLocationFirstVisitForm called with:', formData.email, 'for location:', formData.location_id)

    // For now, just create the client - location-specific logic can be added later
    return await createFirstVisitForm(formData)
  } catch (error) {
    console.error('❌ [LIB] Error in createLocationFirstVisitForm:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Track form analytics
export async function trackFormAnalytics(data: {
  form_type: string
  location_id?: string
  completion_time?: number
  source?: string
}): Promise<{
  success: boolean
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [LIB] trackFormAnalytics called with:', data)

    // Test database connection first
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
      console.error('❌ Database error tracking analytics:', error)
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
    console.error('❌ [LIB] Error in trackFormAnalytics:', error)
    return {
      success: true, // Don't fail the form submission if analytics fails
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
