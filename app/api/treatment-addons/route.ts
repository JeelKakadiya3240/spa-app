import { NextRequest, NextResponse } from 'next/server'
import { getTreatmentAddons, createTreatmentAddon, updateTreatmentAddon, deleteTreatmentAddon, getActiveTreatmentAddons } from '@/lib/treatment-addons'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatment-addons called')

    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get('active') === 'true'

    // Get addons
    let addonsResult
    if (activeOnly) {
      addonsResult = await getActiveTreatmentAddons()
    } else {
      addonsResult = await getTreatmentAddons()
    }

    const response = {
      success: addonsResult.success,
      addons: addonsResult.addons || [],
      source: addonsResult.source,
      error: addonsResult.error,
      metadata: {
        total: addonsResult.addons?.length || 0,
        active: addonsResult.addons?.filter(a => a.is_active).length || 0,
        source: addonsResult.source,
        timestamp: new Date().toISOString()
      }
    }

    console.log('✅ [API] Treatment addons response prepared:', {
      addonsCount: response.addons.length,
      source: response.source
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatment-addons:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        addons: [],
        source: 'error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatment-addons called')

    const body = await request.json()
    const result = await createTreatmentAddon(body)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Treatment addon created successfully')
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('❌ [API] Error in POST /api/treatment-addons:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        source: 'error'
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log('🔍 [API] PUT /api/treatment-addons called')

    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Treatment addon ID is required',
          source: 'error'
        },
        { status: 400 }
      )
    }

    const result = await updateTreatmentAddon(id, updates)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Treatment addon updated successfully')
    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ [API] Error in PUT /api/treatment-addons:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        source: 'error'
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log('🔍 [API] DELETE /api/treatment-addons called')

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Treatment addon ID is required',
          source: 'error'
        },
        { status: 400 }
      )
    }

    const result = await deleteTreatmentAddon(id)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Treatment addon deleted successfully')
    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ [API] Error in DELETE /api/treatment-addons:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        source: 'error'
      },
      { status: 500 }
    )
  }
}
