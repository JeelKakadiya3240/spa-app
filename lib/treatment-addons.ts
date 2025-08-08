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
  console.log('🔍 [LIB] getTreatmentAddons called - using API')
  
  try {
    const response = await fetch('/api/treatment-addons', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('✅ [LIB] Got treatment addons from API:', result.addons?.length)
    
    return result
    
  } catch (error) {
    console.error('❌ [LIB] Error fetching treatment addons via API:', error)
    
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
  console.log('🔍 [LIB] getTreatmentAddonById called - using API:', id)
  
  try {
    const response = await fetch(`/api/treatment-addons/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    
    if (!response.ok) {
      if (response.status === 404) {
        const mockAddon = mockTreatmentAddons.find(addon => addon.id === id)
        return {
          success: !!mockAddon,
          addon: mockAddon,
          source: 'mock',
          error: 'Addon not found in database'
        }
      }
      throw new Error(`API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('✅ [LIB] Got treatment addon from API:', result.addon?.id)
    
    return result
    
  } catch (error) {
    console.error('❌ [LIB] Error fetching treatment addon via API:', error)
    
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
    console.error('❌ [LIB] Error in getActiveTreatmentAddons:', error)
    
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
  console.log('🔍 [LIB] createTreatmentAddon called - using API:', addonData)
  
  try {
    const response = await fetch('/api/treatment-addons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(addonData),
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || `API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('✅ [LIB] Created treatment addon via API:', result.addon?.id)
    
    return result
    
  } catch (error) {
    console.error('❌ [LIB] Error creating treatment addon via API:', error)
    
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
  console.log('🔍 [LIB] updateTreatmentAddon called - using API:', id, updates)
  
  try {
    const response = await fetch(`/api/treatment-addons/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || `API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('✅ [LIB] Updated treatment addon via API:', result.addon?.id)
    
    return result
    
  } catch (error) {
    console.error('❌ [LIB] Error updating treatment addon via API:', error)
    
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
  console.log('🔍 [LIB] deleteTreatmentAddon called - using API:', id)
  
  try {
    const response = await fetch(`/api/treatment-addons/${id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || `API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('✅ [LIB] Deleted treatment addon via API:', id)
    
    return result
    
  } catch (error) {
    console.error('❌ [LIB] Error deleting treatment addon via API:', error)
    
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
  console.log('🔍 [LIB] updateAddonTreatmentAssignments called - using API:', { addonId, assignments })
  
  try {
    const response = await fetch(`/api/treatment-addons/${addonId}/assignments`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ assignments }),
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || `API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('✅ [LIB] Updated addon treatment assignments via API')
    
    return result
    
  } catch (error) {
    console.error('❌ [LIB] Error updating addon treatment assignments via API:', error)
    
    return {
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Legacy functions for backward compatibility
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
  return updateAddonTreatmentAssignments(addonId, [{
    treatment_id: treatmentId,
    custom_price: options?.customPrice,
    is_available: options?.isAvailable !== undefined ? options.isAvailable : true
  }])
}

export async function unassignAddonFromTreatment(
  addonId: string, 
  treatmentId: string
): Promise<{
  success: boolean
  source: 'database' | 'mock' | 'error'
  error?: string
}> {
  // Get current assignments and remove the specified one
  const addonResult = await getTreatmentAddonById(addonId)
  if (!addonResult.success || !addonResult.addon) {
    return {
      success: false,
      source: 'error',
      error: 'Addon not found'
    }
  }
  
  const currentAssignments = addonResult.addon.assigned_treatments || []
  const newAssignments = currentAssignments
    .filter(assignment => assignment.treatment_id !== treatmentId)
    .map(assignment => ({
      treatment_id: assignment.treatment_id,
      custom_price: assignment.custom_price,
      is_available: assignment.is_available
    }))
  
  return updateAddonTreatmentAssignments(addonId, newAssignments)
}
