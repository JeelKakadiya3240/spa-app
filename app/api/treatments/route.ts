import { NextRequest, NextResponse } from 'next/server'
import { getTreatments, createTreatment, updateTreatment, deleteTreatment, getTreatmentCategories } from '@/lib/treatments'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatments called')

    const { searchParams } = new URL(request.url)
    const includeCategories = searchParams.get('include_categories') === 'true'

    // Get treatments
    const treatmentsResult = await getTreatments()
    
    let categoriesResult = null
    if (includeCategories) {
      categoriesResult = await getTreatmentCategories()
    }

    const response = {
      success: treatmentsResult.success,
      treatments: treatmentsResult.treatments || [],
      categories: categoriesResult?.categories || [],
      source: treatmentsResult.source,
      error: treatmentsResult.error,
      metadata: {
        total: treatmentsResult.treatments?.length || 0,
        active: treatmentsResult.treatments?.filter(t => t.is_active).length || 0,
        source: treatmentsResult.source,
        timestamp: new Date().toISOString()
      }
    }

    console.log('✅ [API] Treatments response prepared:', {
      treatmentsCount: response.treatments.length,
      categoriesCount: response.categories.length,
      source: response.source
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatments:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        treatments: [],
        categories: [],
        source: 'error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatments called')

    const body = await request.json()
    const result = await createTreatment(body)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Treatment created successfully')
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('❌ [API] Error in POST /api/treatments:', error)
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
    console.log('🔍 [API] PUT /api/treatments called')

    const body = await request.json()
    const { id, location_settings, ...updates } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Treatment ID is required',
          source: 'error'
        },
        { status: 400 }
      )
    }

    const result = await updateTreatment(id, updates)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    // If location_settings are provided, handle them separately
    if (location_settings && Array.isArray(location_settings)) {
      console.log('🔄 [API] Updating location settings for treatment:', id)
      
      // This would require a separate function to handle location settings
      // For now, we'll just log it and return success
      console.log('📍 [API] Location settings:', location_settings)
    }

    console.log('✅ [API] Treatment updated successfully')
    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ [API] Error in PUT /api/treatments:', error)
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
    console.log('🔍 [API] DELETE /api/treatments called')

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Treatment ID is required',
          source: 'error'
        },
        { status: 400 }
      )
    }

    // For soft delete, we'll update the treatment to set is_active = false
    const result = await updateTreatment(id, { is_active: false })

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Treatment soft deleted successfully')
    return NextResponse.json({
      success: true,
      source: result.source,
      message: 'Treatment deactivated successfully'
    })
  } catch (error) {
    console.error('❌ [API] Error in DELETE /api/treatments:', error)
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
