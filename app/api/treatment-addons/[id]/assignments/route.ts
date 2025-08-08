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

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('🔍 [API] PUT /api/treatment-addons/[id]/assignments called:', params.id)
    
    const body = await request.json()
    console.log('📝 [API] Updating assignments with data:', body)

    if (!body.assignments || !Array.isArray(body.assignments)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Assignments array is required' 
        },
        { status: 400 }
      )
    }

    const supabase = createServiceRoleClient()
    
    // First, delete all existing assignments for this addon
    const { error: deleteError } = await supabase
      .from('treatment_addon_assignments')
      .delete()
      .eq('addon_id', params.id)
    
    if (deleteError) {
      console.error('❌ Database error deleting existing assignments:', deleteError)
      return NextResponse.json(
        { 
          success: false,
          error: deleteError.message
        },
        { status: 500 }
      )
    }
    
    // Then, insert the new assignments
    if (body.assignments.length > 0) {
      const assignmentData = body.assignments.map((assignment: any) => ({
        addon_id: params.id,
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
        return NextResponse.json(
          { 
            success: false,
            error: insertError.message
          },
          { status: 500 }
        )
      }
    }
    
    console.log('✅ [API] Treatment assignments updated successfully')
    return NextResponse.json({
      success: true,
      message: 'Treatment assignments updated successfully',
      source: 'database'
    })
  } catch (error) {
    console.error('❌ [API] Error updating treatment assignments:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update treatment assignments' 
      },
      { status: 500 }
    )
  }
}
