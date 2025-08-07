import { NextRequest, NextResponse } from 'next/server'
import { updateAddonTreatmentAssignments } from '@/lib/treatment-addons'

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

    const result = await updateAddonTreatmentAssignments(params.id, body.assignments)
    
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false,
          error: result.error || 'Failed to update treatment assignments'
        },
        { status: 500 }
      )
    }

    console.log('✅ [API] Treatment assignments updated successfully')
    return NextResponse.json({
      success: true,
      message: 'Treatment assignments updated successfully',
      source: result.source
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
