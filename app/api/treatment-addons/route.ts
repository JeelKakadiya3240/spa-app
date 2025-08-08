import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Create service role client directly in API route
function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Mock data for fallback
const mockTreatmentAddons = [
  {
    id: 'mock-addon-1',
    name: 'Essential Oil Enhancement',
    description: 'Add premium essential oils to any treatment',
    price: 15.00,
    duration: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-addon-2',
    name: 'Extended Session',
    description: 'Add 30 minutes to your treatment',
    price: 35.00,
    duration: 30,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-addon-3',
    name: 'Hot Towel Service',
    description: 'Warm towel application for enhanced relaxation',
    price: 10.00,
    duration: 5,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-addon-4',
    name: 'Scalp Massage Add-on',
    description: 'Relaxing scalp massage addition',
    price: 20.00,
    duration: 15,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-addon-5',
    name: 'Aromatherapy Enhancement',
    description: 'Custom aromatherapy blend for your treatment',
    price: 18.00,
    duration: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-addon-6',
    name: 'Paraffin Hand Treatment',
    description: 'Moisturizing paraffin treatment for hands',
    price: 25.00,
    duration: 20,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

export async function GET() {
  try {
    console.log('🔍 [API] GET /api/treatment-addons called')
    
    const supabase = createServiceRoleClient()
    
    // First, try to get addons without assignments
    const { data: basicAddons, error: basicError } = await supabase
      .from('treatment_addons')
      .select('*')
      .order('name')
    
    if (basicError) {
      console.error('❌ Database error fetching treatment addons:', basicError)
      return NextResponse.json({
        success: true,
        addons: mockTreatmentAddons,
        source: 'mock',
        error: basicError.message
      })
    }
    
    // Try to get assignments separately
    let addonsWithAssignments = basicAddons || []
    
    try {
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
        
        addonsWithAssignments = addonsWithAssignments.map(addon => ({
          ...addon,
          assigned_treatments: assignmentsByAddon[addon.id] || []
        }))
      } else {
        addonsWithAssignments = addonsWithAssignments.map(addon => ({
          ...addon,
          assigned_treatments: []
        }))
      }
    } catch (assignmentErr) {
      console.warn('⚠️ Error loading assignments:', assignmentErr)
      addonsWithAssignments = addonsWithAssignments.map(addon => ({
        ...addon,
        assigned_treatments: []
      }))
    }
    
    console.log(`✅ [API] Returning ${addonsWithAssignments.length} treatment addons from database`)
    return NextResponse.json({
      success: true,
      addons: addonsWithAssignments,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error fetching treatment addons:', error)
    return NextResponse.json({
      success: true,
      addons: mockTreatmentAddons,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatment-addons called')
    
    const body = await request.json()
    console.log('📝 [API] Creating addon with data:', body)

    if (!body.name || typeof body.price !== 'number') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Name and price are required' 
        },
        { status: 400 }
      )
    }

    const supabase = createServiceRoleClient()
    
    const insertData = {
      name: body.name,
      description: body.description || '',
      price: body.price,
      duration: body.duration || 0,
      is_active: body.is_active !== undefined ? body.is_active : true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .insert(insertData)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error creating treatment addon:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message 
        },
        { status: 500 }
      )
    }
    
    console.log('✅ [API] Treatment addon created successfully:', data?.id)
    return NextResponse.json({
      success: true,
      addon: { ...data, assigned_treatments: [] },
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error creating treatment addon:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create treatment addon' 
      },
      { status: 500 }
    )
  }
}
