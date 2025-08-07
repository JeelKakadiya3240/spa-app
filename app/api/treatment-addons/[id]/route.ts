import { NextRequest, NextResponse } from 'next/server'
import { getTreatmentAddonById, updateTreatmentAddon, deleteTreatmentAddon } from '@/lib/treatment-addons'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('🔍 [API] GET /api/treatment-addons/[id] called:', params.id)
    
    if (!params.id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Addon ID is required' 
        },
        { status: 400 }
      )
    }

    const result = await getTreatmentAddonById(params.id)
    
    if (!result.success || !result.addon) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Treatment addon not found'
        },
        { status: 404 }
      )
    }

    console.log('✅ [API] Treatment addon found:', result.addon.id)
    return NextResponse.json({
      success: true,
      addon: result.addon,
      source: result.source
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
    
    if (!params.id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Addon ID is required' 
        },
        { status: 400 }
      )
    }

    const body = await request.json()
    console.log('📝 [API] Updating addon with data:', body)

    // Validate fields if provided
    if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Name must be a non-empty string' 
        },
        { status: 400 }
      )
    }

    if (body.price !== undefined && (typeof body.price !== 'number' || body.price < 0)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Price must be a positive number' 
        },
        { status: 400 }
      )
    }

    if (body.duration !== undefined && (typeof body.duration !== 'number' || body.duration < 0)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Duration must be a positive number' 
        },
        { status: 400 }
      )
    }

    // Prepare update data
    const updateData: any = {}
    if (body.name !== undefined) updateData.name = body.name.trim()
    if (body.description !== undefined) updateData.description = body.description?.trim() || ''
    if (body.price !== undefined) updateData.price = body.price
    if (body.duration !== undefined) updateData.duration = body.duration
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    const result = await updateTreatmentAddon(params.id, updateData)
    
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false,
          error: result.error || 'Failed to update treatment addon'
        },
        { status: 500 }
      )
    }

    console.log('✅ [API] Treatment addon updated successfully:', result.addon?.id)
    return NextResponse.json({
      success: true,
      addon: result.addon,
      source: result.source,
      message: 'Treatment addon updated successfully'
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
    
    if (!params.id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Addon ID is required' 
        },
        { status: 400 }
      )
    }

    const result = await deleteTreatmentAddon(params.id)
    
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false,
          error: result.error || 'Failed to delete treatment addon'
        },
        { status: 500 }
      )
    }

    console.log('✅ [API] Treatment addon deleted successfully:', params.id)
    return NextResponse.json({
      success: true,
      source: result.source,
      message: 'Treatment addon deleted successfully'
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
