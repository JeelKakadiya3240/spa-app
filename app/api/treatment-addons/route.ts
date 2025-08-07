import { NextRequest, NextResponse } from 'next/server'
import { getTreatmentAddons, createTreatmentAddon } from '@/lib/treatment-addons'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatment-addons called')
    
    const result = await getTreatmentAddons()
    
    console.log(`✅ [API] Returning ${result.addons.length} treatment addons from ${result.source}`)
    
    return NextResponse.json({
      success: result.success,
      addons: result.addons,
      source: result.source,
      error: result.error,
      count: result.addons.length
    })
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatment-addons:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch treatment addons',
        addons: [],
        source: 'error',
        count: 0
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatment-addons called')
    
    const body = await request.json()
    console.log('📝 [API] Creating addon with data:', body)

    // Validate required fields
    if (!body.name || typeof body.name !== 'string') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Name is required and must be a string' 
        },
        { status: 400 }
      )
    }

    if (!body.price || typeof body.price !== 'number' || body.price < 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Price is required and must be a positive number' 
        },
        { status: 400 }
      )
    }

    // Validate optional fields
    if (body.duration && (typeof body.duration !== 'number' || body.duration < 0)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Duration must be a positive number' 
        },
        { status: 400 }
      )
    }

    const addonData = {
      name: body.name.trim(),
      description: body.description?.trim() || '',
      price: body.price,
      duration: body.duration || 0,
      is_active: body.is_active !== undefined ? body.is_active : true
    }

    const result = await createTreatmentAddon(addonData)
    
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false,
          error: result.error || 'Failed to create treatment addon'
        },
        { status: 500 }
      )
    }

    console.log('✅ [API] Treatment addon created successfully:', result.addon?.id)
    return NextResponse.json({
      success: true,
      addon: result.addon,
      source: result.source,
      message: 'Treatment addon created successfully'
    }, { status: 201 })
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
