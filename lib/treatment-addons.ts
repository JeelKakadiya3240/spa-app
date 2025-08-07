import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'

export interface TreatmentAddon {
  id: string
  name: string
  description?: string
  price: number
  duration: number
  category?: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface CreateTreatmentAddonData {
  name: string
  description?: string
  price: number
  duration: number
  category?: string
  is_active?: boolean
}

export interface UpdateTreatmentAddonData {
  name?: string
  description?: string
  price?: number
  duration?: number
  category?: string
  is_active?: boolean
}

export interface TreatmentAddonAssociation {
  id: string
  treatment_id: string
  addon_id: string
  is_recommended: boolean
  created_at?: string
  updated_at?: string
  addon?: TreatmentAddon
}

// Mock data for fallback
const mockTreatmentAddons: TreatmentAddon[] = [
  {
    id: '1',
    name: 'Aromatherapy Enhancement',
    description: 'Add essential oils to enhance relaxation during your treatment',
    price: 15,
    duration: 0,
    category: 'Enhancement',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    name: 'Hot Towel Treatment',
    description: 'Warm towel application for ultimate comfort',
    price: 10,
    duration: 5,
    category: 'Comfort',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '3',
    name: 'Scalp Massage',
    description: 'Relaxing scalp massage to complete your treatment',
    price: 20,
    duration: 10,
    category: 'Massage',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '4',
    name: 'Eye Treatment',
    description: 'Specialized treatment for the delicate eye area',
    price: 25,
    duration: 15,
    category: 'Facial',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '5',
    name: 'Paraffin Hand Treatment',
    description: 'Moisturizing paraffin treatment for hands',
    price: 18,
    duration: 10,
    category: 'Hand Care',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '6',
    name: 'Foot Soak',
    description: 'Relaxing herbal foot soak',
    price: 12,
    duration: 15,
    category: 'Foot Care',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
]

// Get all treatment addons
export async function getTreatmentAddons(): Promise<{
  success: boolean
  addons?: TreatmentAddon[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getTreatmentAddons called')

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock treatment addons')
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
      console.error('❌ Database error fetching treatment addons:', error)
      return {
        success: true,
        addons: mockTreatmentAddons,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Treatment addons fetched from database:', data?.length)
    return {
      success: true,
      addons: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getTreatmentAddons:', error)
    return {
      success: true,
      addons: mockTreatmentAddons,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get active treatment addons only
export async function getActiveTreatmentAddons(): Promise<{
  success: boolean
  addons?: TreatmentAddon[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getActiveTreatmentAddons called')

    const result = await getTreatmentAddons()
    if (!result.success || !result.addons) {
      return result
    }

    const activeAddons = result.addons.filter(addon => addon.is_active)
    return {
      ...result,
      addons: activeAddons
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getActiveTreatmentAddons:', error)
    return {
      success: true,
      addons: mockTreatmentAddons.filter(a => a.is_active),
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment addon by ID
export async function getTreatmentAddonById(id: string): Promise<{
  success: boolean
  addon?: TreatmentAddon
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getTreatmentAddonById called with:', id)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const mockAddon = mockTreatmentAddons.find(a => a.id === id)
      return {
        success: !!mockAddon,
        addon: mockAddon,
        source: 'mock',
        error: mockAddon ? undefined : 'Treatment addon not found in mock data'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('❌ Database error fetching treatment addon:', error)
      const mockAddon = mockTreatmentAddons.find(a => a.id === id)
      return {
        success: !!mockAddon,
        addon: mockAddon,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Treatment addon fetched from database')
    return {
      success: true,
      addon: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getTreatmentAddonById:', error)
    const mockAddon = mockTreatmentAddons.find(a => a.id === id)
    return {
      success: !!mockAddon,
      addon: mockAddon,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Create treatment addon
export async function createTreatmentAddon(addonData: CreateTreatmentAddonData): Promise<{
  success: boolean
  addon?: TreatmentAddon
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] createTreatmentAddon called with:', addonData.name)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      // Create mock addon
      const mockAddon: TreatmentAddon = {
        id: `mock-${Date.now()}`,
        ...addonData,
        is_active: addonData.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      
      return {
        success: true,
        addon: mockAddon,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addons')
      .insert({
        ...addonData,
        is_active: addonData.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select('*')
      .single()

    if (error) {
      console.error('❌ Database error creating treatment addon:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Treatment addon created in database')
    return {
      success: true,
      addon: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in createTreatmentAddon:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Update treatment addon
export async function updateTreatmentAddon(
  id: string,
  updates: UpdateTreatmentAddonData
): Promise<{
  success: boolean
  addon?: TreatmentAddon
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] updateTreatmentAddon called with:', { id, updates })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'mock',
        error: 'Cannot update treatment addon: database not available'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addons')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single()

    if (error) {
      console.error('❌ Database error updating treatment addon:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Treatment addon updated in database')
    return {
      success: true,
      addon: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in updateTreatmentAddon:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Delete treatment addon (soft delete)
export async function deleteTreatmentAddon(id: string): Promise<{
  success: boolean
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] deleteTreatmentAddon called with:', id)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'mock',
        error: 'Cannot delete treatment addon: database not available'
      }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from('treatment_addons')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (error) {
      console.error('❌ Database error deleting treatment addon:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Treatment addon deleted from database')
    return {
      success: true,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in deleteTreatmentAddon:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Search treatment addons
export async function searchTreatmentAddons(query: string): Promise<{
  success: boolean
  addons?: TreatmentAddon[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] searchTreatmentAddons called with:', query)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const filteredAddons = mockTreatmentAddons.filter(addon =>
        addon.name.toLowerCase().includes(query.toLowerCase()) ||
        addon.description?.toLowerCase().includes(query.toLowerCase()) ||
        addon.category?.toLowerCase().includes(query.toLowerCase())
      )
      return {
        success: true,
        addons: filteredAddons,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .or(`name.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`)
      .order('name')

    if (error) {
      console.error('❌ Database error searching treatment addons:', error)
      const filteredAddons = mockTreatmentAddons.filter(addon =>
        addon.name.toLowerCase().includes(query.toLowerCase()) ||
        addon.description?.toLowerCase().includes(query.toLowerCase()) ||
        addon.category?.toLowerCase().includes(query.toLowerCase())
      )
      return {
        success: true,
        addons: filteredAddons,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Treatment addons searched successfully:', data?.length)
    return {
      success: true,
      addons: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in searchTreatmentAddons:', error)
    const filteredAddons = mockTreatmentAddons.filter(addon =>
      addon.name.toLowerCase().includes(query.toLowerCase()) ||
      addon.description?.toLowerCase().includes(query.toLowerCase()) ||
      addon.category?.toLowerCase().includes(query.toLowerCase())
    )
    return {
      success: true,
      addons: filteredAddons,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment addons by category
export async function getTreatmentAddonsByCategory(category: string): Promise<{
  success: boolean
  addons?: TreatmentAddon[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getTreatmentAddonsByCategory called with:', category)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      const filteredAddons = mockTreatmentAddons.filter(addon => 
        addon.category?.toLowerCase() === category.toLowerCase() && addon.is_active
      )
      return {
        success: true,
        addons: filteredAddons,
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .eq('category', category)
      .eq('is_active', true)
      .order('name')

    if (error) {
      console.error('❌ Database error fetching addons by category:', error)
      const filteredAddons = mockTreatmentAddons.filter(addon => 
        addon.category?.toLowerCase() === category.toLowerCase() && addon.is_active
      )
      return {
        success: true,
        addons: filteredAddons,
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Treatment addons by category fetched successfully:', data?.length)
    return {
      success: true,
      addons: data || [],
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getTreatmentAddonsByCategory:', error)
    const filteredAddons = mockTreatmentAddons.filter(addon => 
      addon.category?.toLowerCase() === category.toLowerCase() && addon.is_active
    )
    return {
      success: true,
      addons: filteredAddons,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get unique addon categories
export async function getTreatmentAddonCategories(): Promise<{
  success: boolean
  categories?: string[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getTreatmentAddonCategories called')

    const addonsResult = await getTreatmentAddons()
    if (!addonsResult.success || !addonsResult.addons) {
      return {
        success: false,
        source: addonsResult.source,
        error: addonsResult.error || 'Failed to fetch addons for categories'
      }
    }

    const categories = Array.from(new Set(
      addonsResult.addons
        .filter(addon => addon.category && addon.is_active)
        .map(addon => addon.category!)
    )).sort()

    console.log('✅ [DEBUG] Treatment addon categories extracted:', categories)
    return {
      success: true,
      categories,
      source: addonsResult.source
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getTreatmentAddonCategories:', error)
    const categories = Array.from(new Set(
      mockTreatmentAddons
        .filter(addon => addon.category && addon.is_active)
        .map(addon => addon.category!)
    )).sort()
    return {
      success: true,
      categories,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get treatment addon statistics
export async function getTreatmentAddonStats(): Promise<{
  success: boolean
  stats?: {
    totalAddons: number
    activeAddons: number
    inactiveAddons: number
    averagePrice: number
    averageDuration: number
    addonsByCategory: Record<string, number>
    priceRange: { min: number; max: number }
  }
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getTreatmentAddonStats called')

    const addonsResult = await getTreatmentAddons()
    if (!addonsResult.success || !addonsResult.addons) {
      return {
        success: false,
        source: addonsResult.source,
        error: addonsResult.error || 'Failed to fetch addons for stats'
      }
    }

    const addons = addonsResult.addons
    const totalAddons = addons.length
    const activeAddons = addons.filter(a => a.is_active).length
    const inactiveAddons = totalAddons - activeAddons

    const prices = addons.map(a => a.price)
    const averagePrice = prices.reduce((sum, price) => sum + price, 0) / totalAddons || 0
    const averageDuration = addons.reduce((sum, a) => sum + a.duration, 0) / totalAddons || 0

    const addonsByCategory: Record<string, number> = {}
    addons.forEach(addon => {
      const category = addon.category || 'Uncategorized'
      addonsByCategory[category] = (addonsByCategory[category] || 0) + 1
    })

    const priceRange = {
      min: Math.min(...prices),
      max: Math.max(...prices)
    }

    const stats = {
      totalAddons,
      activeAddons,
      inactiveAddons,
      averagePrice: Math.round(averagePrice * 100) / 100,
      averageDuration: Math.round(averageDuration),
      addonsByCategory,
      priceRange
    }

    console.log('✅ [DEBUG] Treatment addon stats calculated:', stats)
    return {
      success: true,
      stats,
      source: addonsResult.source
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getTreatmentAddonStats:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Get addons for a specific treatment
export async function getAddonsForTreatment(treatmentId: string): Promise<{
  success: boolean
  addons?: TreatmentAddon[]
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] getAddonsForTreatment called with:', treatmentId)

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      // Return all active addons as fallback
      return {
        success: true,
        addons: mockTreatmentAddons.filter(a => a.is_active),
        source: 'mock'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addon_associations')
      .select(`
        *,
        addon:treatment_addons(*)
      `)
      .eq('treatment_id', treatmentId)
      .eq('addon.is_active', true)

    if (error) {
      console.error('❌ Database error fetching addons for treatment:', error)
      return {
        success: true,
        addons: mockTreatmentAddons.filter(a => a.is_active),
        source: 'mock',
        error: `Database error: ${error.message}`
      }
    }

    const addons = data?.map(association => association.addon).filter(Boolean) || []
    console.log('✅ [DEBUG] Addons for treatment fetched successfully:', addons.length)
    return {
      success: true,
      addons,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in getAddonsForTreatment:', error)
    return {
      success: true,
      addons: mockTreatmentAddons.filter(a => a.is_active),
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Associate addon with treatment
export async function associateAddonWithTreatment(
  treatmentId: string,
  addonId: string,
  isRecommended: boolean = false
): Promise<{
  success: boolean
  association?: TreatmentAddonAssociation
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] associateAddonWithTreatment called with:', { treatmentId, addonId, isRecommended })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'mock',
        error: 'Cannot associate addon with treatment: database not available'
      }
    }

    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('treatment_addon_associations')
      .insert({
        treatment_id: treatmentId,
        addon_id: addonId,
        is_recommended: isRecommended,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        *,
        addon:treatment_addons(*)
      `)
      .single()

    if (error) {
      console.error('❌ Database error associating addon with treatment:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Addon associated with treatment in database')
    return {
      success: true,
      association: data,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in associateAddonWithTreatment:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Remove addon association from treatment
export async function removeAddonFromTreatment(
  treatmentId: string,
  addonId: string
): Promise<{
  success: boolean
  source: 'database' | 'mock'
  error?: string
}> {
  try {
    console.log('🔍 [DEBUG] removeAddonFromTreatment called with:', { treatmentId, addonId })

    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      return {
        success: false,
        source: 'mock',
        error: 'Cannot remove addon from treatment: database not available'
      }
    }

    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from('treatment_addon_associations')
      .delete()
      .eq('treatment_id', treatmentId)
      .eq('addon_id', addonId)

    if (error) {
      console.error('❌ Database error removing addon from treatment:', error)
      return {
        success: false,
        source: 'database',
        error: `Database error: ${error.message}`
      }
    }

    console.log('✅ [DEBUG] Addon removed from treatment in database')
    return {
      success: true,
      source: 'database'
    }
  } catch (error) {
    console.error('❌ [DEBUG] Error in removeAddonFromTreatment:', error)
    return {
      success: false,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
