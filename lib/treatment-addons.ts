import { createServiceRoleClient, testDatabaseConnection } from './supabase'

export interface TreatmentAddon {
  id: string
  name: string
  description?: string
  price: number
  duration: number
  is_active: boolean
  created_at: string
  updated_at: string
  // Treatment assignments
  assigned_treatments?: {
    treatment_id: string
    treatment_name?: string
    custom_price?: number
    is_available: boolean
  }[]
}

// Mock data for fallback
const mockTreatmentAddons: TreatmentAddon[] = [
  {
    id: 'mock-addon-1',
    name: 'Essential Oil Enhancement',
    description: 'Add premium essential oils to any treatment',
    price: 15.00,
    duration: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    assigned_treatments: [
      { treatment_id: '1', treatment_name: 'Relaxing Massage', is_available: true },
      { treatment_id: '2', treatment_name: 'Deep Tissue Massage', is_available: true, custom_price: 20.00 }
    ]
  },
  {
    id: 'mock-addon-2',
    name: 'Extended Session',
    description: 'Add 30 minutes to your treatment',
    price: 35.00,
    duration: 30,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    assigned_treatments: [
      { treatment_id: '1', treatment_name: 'Relaxing Massage', is_available: true },
      { treatment_id: '3', treatment_name: 'Hot Stone Massage', is_available: true }
    ]
  },
  {
    id: 'mock-addon-3',
    name: 'Hot Towel Service',
    description: 'Warm towel application for enhanced relaxation',
    price: 10.00,
    duration: 5,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    assigned_treatments: []
  },
  {
    id: 'mock-addon-4',
    name: 'Scalp Massage Add-on',
    description: 'Relaxing scalp massage addition',
    price: 20.00,
    duration: 15,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    assigned_treatments: [
      { treatment_id: '4', treatment_name: 'Facial Treatment', is_available: true }
    ]
  },
  {
    id: 'mock-addon-5',
    name: 'Aromatherapy Enhancement',
    description: 'Custom aromatherapy blend for your treatment',
    price: 18.00,
    duration: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    assigned_treatments: []
  },
  {
    id: 'mock-addon-6',
    name: 'Paraffin Hand Treatment',
    description: 'Moisturizing paraffin treatment for hands',
    price: 25.00,
    duration: 20,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    assigned_treatments: []
  }
]

export async function getTreatmentAddons(): Promise<{
  success: boolean
  addons: TreatmentAddon[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] getTreatmentAddons called')
  
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock treatment addons')
      return {
        success: true,
        addons: mockTreatmentAddons,
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    // First, try to get addons without assignments to see if basic table exists
    const { data: basicAddons, error: basicError } = await supabase
      .from('treatment_addons')
      .select('*')
      .order('name')
    
    if (basicError) {
      console.error('❌ Database error fetching basic treatment addons:', basicError)
      return {
        success: true,
        addons: mockTreatmentAddons,
        source: 'mock',
        error: basicError.message
      }
    }
    
    // Now try to get assignments separately
    let addonsWithAssignments = basicAddons || []
    
    try {
      // Get all assignments with treatment details
      const { data: assignments, error: assignmentError } = await supabase
        .from('treatment_addon_assignments')
        .select(`
          addon_id,
          treatment_id,
          custom_price,
          is_available,
          treatments (
            id,
            name
          )
        `)
      
      if (!assignmentError && assignments) {
        // Group assignments by addon_id
        const assignmentsByAddon: { [key: string]: any[] } = {}
        assignments.forEach(assignment => {
          if (!assignmentsByAddon[assignment.addon_id]) {
            assignmentsByAddon[assignment.addon_id] = []
          }
          assignmentsByAddon[assignment.addon_id].push({
            treatment_id: assignment.treatment_id,
            treatment_name: assignment.treatments?.name,
            custom_price: assignment.custom_price,
            is_available: assignment.is_available
          })
        })
        
        // Add assignments to addons
        addonsWithAssignments = addonsWithAssignments.map(addon => ({
          ...addon,
          assigned_treatments: assignmentsByAddon[addon.id] || []
        }))
        
        console.log(`✅ Loaded ${addonsWithAssignments.length} treatment addons with assignments from database`)
      } else {
        console.warn('⚠️ Could not load assignments, using addons without assignments:', assignmentError?.message)
        // Add empty assignments array
        addonsWithAssignments = addonsWithAssignments.map(addon => ({
          ...addon,
          assigned_treatments: []
        }))
      }
    } catch (assignmentErr) {
      console.warn('⚠️ Error loading assignments, using addons without assignments:', assignmentErr)
      addonsWithAssignments = addonsWithAssignments.map(addon => ({
        ...addon,
        assigned_treatments: []
      }))
    }
    
    return {
      success: true,
      addons: addonsWithAssignments,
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

export async function getTreatmentAddonById(id: string): Promise<{
  success: boolean
  addon?: TreatmentAddon
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] getTreatmentAddonById called:', id)
  
  try {
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock treatment addon')
      const mockAddon = mockTreatmentAddons.find(addon => addon.id === id)
      return {
        success: !!mockAddon,
        addon: mockAddon,
        source: 'mock',
        error: connectionTest.error
      }
    }
    
    const supabase = createServiceRoleClient()
    
    // Get the basic addon first
    const { data: addon, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) {
      console.error('❌ Database error fetching treatment addon:', error)
      const mockAddon = mockTreatmentAddons.find(addon => addon.id === id)
      return {
        success: !!mockAddon,
        addon: mockAddon,
        source: 'mock',
        error: error.message
      }
    }
    
    // Try to get assignments
    let assigned_treatments: any[] = []
    try {
      const { data: assignments, error: assignmentError } = await supabase
        .from('treatment_addon_assignments')
        .select(`
          treatment_id,
          custom_price,
          is_available,
          treatments (
            id,
            name
          )
        `)
        .eq('addon_id', id)
      
      if (!assignmentError && assignments) {
        assigned_treatments = assignments.map(assignment => ({
          treatment_id: assignment.treatment_id,
          treatment_name: assignment.treatments?.name,
          custom_price: assignment.custom_price,
          is_available: assignment.is_available
        }))
      }
    } catch (assignmentErr) {
      console.warn('⚠️ Could not load assignments for addon:', assignmentErr)
    }
    
    const transformedAddon = {
      ...addon,
      assigned_treatments
    }
    
    console.log('✅ Loaded treatment addon from database:', addon?.id)
    
    return {
      success: true,
      addon: transformedAddon,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in getTreatmentAddonById:', error)
    
    const mockAddon = mockTreatmentAddons.find(addon => addon.id === id)
    return {
      success: !!mockAddon,
      addon: mockAddon,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function getActiveTreatmentAddons(): Promise<{
  success: boolean
  addons: TreatmentAddon[]
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  try {
    const result = await getTreatmentAddons()
    
    if (!result.success) {
      return result
    }
    
    const activeAddons = result.addons.filter(addon => addon.is_active)
    
    return {
      success: true,
      addons: activeAddons,
      source: result.source,
      error: result.error
    }
    
  } catch (error) {
    console.error('❌ Error in getActiveTreatmentAddons:', error)
    
    return {
      success: true,
      addons: mockTreatmentAddons.filter(addon => addon.is_active),
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function createTreatmentAddon(addonData: Partial<TreatmentAddon>): Promise<{
  success: boolean
  addon?: TreatmentAddon
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] createTreatmentAddon called:', addonData)
  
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
    
    const insertData = {
      name: addonData.name,
      description: addonData.description || '',
      price: addonData.price,
      duration: addonData.duration || 0,
      is_active: addonData.is_active !== undefined ? addonData.is_active : true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    
    console.log('📝 [LIB] Inserting addon data:', insertData)
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .insert(insertData)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error creating treatment addon:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    console.log('✅ Treatment addon created successfully:', data?.id)
    
    return {
      success: true,
      addon: { ...data, assigned_treatments: [] },
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in createTreatmentAddon:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function updateTreatmentAddon(id: string, updates: Partial<TreatmentAddon>): Promise<{
  success: boolean
  addon?: TreatmentAddon
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] updateTreatmentAddon called:', id, updates)
  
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
    
    // Only include fields that exist in the database table
    const updateData: any = {
      updated_at: new Date().toISOString()
    }
    
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.description !== undefined) updateData.description = updates.description
    if (updates.price !== undefined) updateData.price = updates.price
    if (updates.duration !== undefined) updateData.duration = updates.duration
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active
    
    console.log('📝 [LIB] Updating addon data:', updateData)
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error updating treatment addon:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    console.log('✅ Treatment addon updated successfully:', data?.id)
    
    // Get the updated addon with assignments
    const updatedAddonResult = await getTreatmentAddonById(id)
    
    return {
      success: true,
      addon: updatedAddonResult.addon || data,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in updateTreatmentAddon:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function deleteTreatmentAddon(id: string): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] deleteTreatmentAddon called:', id)
  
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
      .from('treatment_addons')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
    
    if (error) {
      console.error('❌ Database error deleting treatment addon:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    console.log('✅ Treatment addon deleted successfully:', id)
    
    return {
      success: true,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in deleteTreatmentAddon:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function assignAddonToTreatment(
  addonId: string, 
  treatmentId: string, 
  options?: {
    customPrice?: number
    isAvailable?: boolean
  }
): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] assignAddonToTreatment called:', { addonId, treatmentId, options })
  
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
    
    const assignmentData = {
      addon_id: addonId,
      treatment_id: treatmentId,
      custom_price: options?.customPrice || null,
      is_available: options?.isAvailable !== undefined ? options.isAvailable : true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    
    const { error } = await supabase
      .from('treatment_addon_assignments')
      .upsert(assignmentData, {
        onConflict: 'addon_id,treatment_id'
      })
    
    if (error) {
      console.error('❌ Database error assigning addon to treatment:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    console.log('✅ Addon assigned to treatment successfully')
    
    return {
      success: true,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in assignAddonToTreatment:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function unassignAddonFromTreatment(
  addonId: string, 
  treatmentId: string
): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] unassignAddonFromTreatment called:', { addonId, treatmentId })
  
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
    
    const { error } = await supabase
      .from('treatment_addon_assignments')
      .delete()
      .eq('addon_id', addonId)
      .eq('treatment_id', treatmentId)
    
    if (error) {
      console.error('❌ Database error unassigning addon from treatment:', error)
      return {
        success: false,
        source: 'error',
        error: error.message
      }
    }
    
    console.log('✅ Addon unassigned from treatment successfully')
    
    return {
      success: true,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in unassignAddonFromTreatment:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function updateAddonTreatmentAssignments(
  addonId: string,
  assignments: {
    treatment_id: string
    custom_price?: number
    is_available: boolean
  }[]
): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  console.log('🔍 [LIB] updateAddonTreatmentAssignments called:', { addonId, assignments })
  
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
    
    // First, delete all existing assignments for this addon
    const { error: deleteError } = await supabase
      .from('treatment_addon_assignments')
      .delete()
      .eq('addon_id', addonId)
    
    if (deleteError) {
      console.error('❌ Database error deleting existing assignments:', deleteError)
      return {
        success: false,
        source: 'error',
        error: deleteError.message
      }
    }
    
    // Then, insert the new assignments
    if (assignments.length > 0) {
      const assignmentData = assignments.map(assignment => ({
        addon_id: addonId,
        treatment_id: assignment.treatment_id,
        custom_price: assignment.custom_price || null,
        is_available: assignment.is_available,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }))
      
      const { error: insertError } = await supabase
        .from('treatment_addon_assignments')
        .insert(assignmentData)
      
      if (insertError) {
        console.error('❌ Database error inserting new assignments:', insertError)
        return {
          success: false,
          source: 'error',
          error: insertError.message
        }
      }
    }
    
    console.log('✅ Addon treatment assignments updated successfully')
    
    return {
      success: true,
      source: 'database'
    }
    
  } catch (error) {
    console.error('❌ Error in updateAddonTreatmentAssignments:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
