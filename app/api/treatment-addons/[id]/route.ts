import { NextRequest, NextResponse } from 'next/server'
import { getTreatmentAddonById, updateTreatmentAddon, deleteTreatmentAddon } from '@/lib/treatment-addons'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const addon = await getTreatmentAddonById(params.id)
    
    if (!addon) {
      return NextResponse.json(
        { error: 'Treatment addon not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      addon: addon
    })
  } catch (error) {
    console.error('Error fetching treatment addon:', error)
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
    const body = await request.json()
    console.log('🔄 Updating treatment addon:', params.id)

    const addon = await updateTreatmentAddon(params.id, body)
    
    console.log('✅ Treatment addon updated successfully')
    return NextResponse.json({
      success: true,
      addon: addon
    })
  } catch (error) {
    console.error('❌ Error updating treatment addon:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update treatment addon' 
      },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'toggle_status') {
      // Get current addon to toggle its status
      const currentAddon = await getTreatmentAddonById(params.id)
      if (!currentAddon) {
        return NextResponse.json(
          { error: 'Treatment addon not found' },
          { status: 404 }
        )
      }

      const updatedAddon = await updateTreatmentAddon(params.id, {
        is_active: !currentAddon.is_active
      })

      return NextResponse.json({
        success: true,
        addon: updatedAddon
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('❌ Error in PATCH treatment addon:', error)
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
    const { searchParams } = new URL(request.url)
    const hard = searchParams.get('hard') === 'true'

    if (hard) {
      // Hard delete - actually remove from database
      // This would require a different function, for now we'll just soft delete
      console.log('⚠️ Hard delete requested but not implemented, performing soft delete')
    }

    await deleteTreatmentAddon(params.id)
    
    console.log('✅ Treatment addon deleted successfully')
    return NextResponse.json({
      success: true,
      message: 'Treatment addon deleted successfully'
    })
  } catch (error) {
    console.error('❌ Error deleting treatment addon:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete treatment addon' 
      },
      { status: 500 }
    )
  }
}
