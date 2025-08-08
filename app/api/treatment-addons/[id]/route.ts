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

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('🔍 [API] GET /api/treatment-addons/[id] called:', params.id)
    
    const supabase = createServiceRoleClient()
    
    const { data: addon, error } = await supabase
      .from('treatment_addons')
      .select('*')
      .eq('id', params.id)
      .single()
    
    if (error) {
      console.error('❌ Database error fetching treatment addon:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message 
        },
        { status: 404 }
      )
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
        .eq('addon_id', params.id)
      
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
    
    console.log('✅ [API] Loaded treatment addon from database:', addon?.id)
    return NextResponse.json({
      success: true,
      addon: transformedAddon,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error fetching treatment addon:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch treatment addon' 
      },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('🔍 [API] PUT /api/treatment-addons/[id] called:', params.id)
    
    const body = await request.json()
    console.log('📝 [API] Updating addon with data:', body)

    const supabase = createServiceRoleClient()
    
    const updateData: any = {
      updated_at: new Date().toISOString()
    }
    
    if (body.name !== undefined) updateData.name = body.name
    if (body.description !== undefined) updateData.description = body.description
    if (body.price !== undefined) updateData.price = body.price
    if (body.duration !== undefined) updateData.duration = body.duration
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    
    const { data, error } = await supabase
      .from('treatment_addons')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error updating treatment addon:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message 
        },
        { status: 500 }
      )
    }
    
    console.log('✅ [API] Treatment addon updated successfully:', data?.id)
    return NextResponse.json({
      success: true,
      addon: data,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error updating treatment addon:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update treatment addon' 
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('🔍 [API] DELETE /api/treatment-addons/[id] called:', params.id)
    
    const supabase = createServiceRoleClient()
    
    // Soft delete by setting is_active = false
    const { error } = await supabase
      .from('treatment_addons')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', params.id)
    
    if (error) {
      console.error('❌ Database error deleting treatment addon:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message 
        },
        { status: 500 }
      )
    }
    
    console.log('✅ [API] Treatment addon deleted successfully:', params.id)
    return NextResponse.json({
      success: true,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error deleting treatment addon:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete treatment addon' 
      },
      { status: 500 }
    )
  }
}
