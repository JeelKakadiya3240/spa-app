import { NextRequest, NextResponse } from 'next/server'
import { getTreatments, getTreatmentCategories, createTreatment, updateTreatment, deleteTreatment } from '@/lib/treatments'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeCategories = searchParams.get('include_categories') === 'true'
    
    console.log('🔍 [API] GET /api/treatments called')
    
    // Get treatments
    const treatmentsResult = await getTreatments()
    
    let categoriesResult = null
    if (includeCategories) {
      categoriesResult = await getTreatmentCategories()
    }
    
    const response = {
      success: treatmentsResult.success,
      treatments: treatmentsResult.treatments || [],
      source: treatmentsResult.source,
      error: treatmentsResult.error
    }
    
    if (includeCategories && categoriesResult) {
      response.categories = categoriesResult.categories || []
    }
    
    console.log(`✅ [API] Returning ${response.treatments.length} treatments from ${response.source}`)
    
    return NextResponse.json(response)
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatments:', error)
    return NextResponse.json(
      {
        success: false,
        treatments: [],
        source: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatments called')
    
    const body = await request.json()
    console.log('📝 [API] Create treatment data:', body)
    
    // Validate required fields
    if (!body.name || !body.base_price || !body.duration) {
      return NextResponse.json(
        {
          success: false,
          source: 'validation',
          error: 'Missing required fields: name, base_price, duration'
        },
        { status: 400 }
      )
    }
    
    // Prepare treatment data for creation
    const treatmentData = {
      name: body.name,
      description: body.description || '',
      base_price: parseFloat(body.base_price),
      duration: parseInt(body.duration),
      category_id: body.treatment_categories || null,
      is_active: body.is_active !== false, // Default to true
      requires_consent: body.consent_required || false,
      consent_text: body.consent_text || ''
    }
    
    console.log('🔄 [API] Creating treatment with data:', treatmentData)
    
    // Create the treatment
    const result = await createTreatment(treatmentData)
    
    if (!result.success) {
      console.error('❌ [API] Failed to create treatment:', result.error)
      return NextResponse.json(
        {
          success: false,
          source: result.source,
          error: result.error || 'Failed to create treatment'
        },
        { status: 500 }
      )
    }
    
    console.log('✅ [API] Treatment created successfully:', result.treatment?.name)
    
    // Handle location settings if provided
    if (body.location_settings && Array.isArray(body.location_settings) && result.treatment) {
      console.log('🔄 [API] Processing location settings:', body.location_settings.length)
      
      // TODO: Implement location settings creation
      // For now, we'll just log them
      for (const locationSetting of body.location_settings) {
        if (locationSetting.is_available) {
          console.log(`📍 [API] Location ${locationSetting.location_id}: available, price: ${locationSetting.custom_price || 'default'}`)
        }
      }
    }
    
    return NextResponse.json({
      success: true,
      treatment: result.treatment,
      source: result.source
    })
    
  } catch (error) {
    console.error('❌ [API] Error in POST /api/treatments:', error)
    return NextResponse.json(
      {
        success: false,
        source: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log('🔍 [API] PUT /api/treatments called')
    
    const body = await request.json()
    console.log('📝 [API] Update treatment data:', body)
    
    // Validate required fields
    if (!body.id) {
      return NextResponse.json(
        {
          success: false,
          source: 'validation',
          error: 'Missing required field: id'
        },
        { status: 400 }
      )
    }
    
    // Prepare update data
    const updateData: any = {}
    
    if (body.name !== undefined) updateData.name = body.name
    if (body.description !== undefined) updateData.description = body.description
    if (body.base_price !== undefined) updateData.base_price = parseFloat(body.base_price)
    if (body.duration !== undefined) updateData.duration = parseInt(body.duration)
    if (body.treatment_categories !== undefined) updateData.treatment_categories = body.treatment_categories
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.consent_required !== undefined) updateData.consent_required = body.consent_required
    if (body.consent_text !== undefined) updateData.consent_text = body.consent_text
    
    console.log('🔄 [API] Updating treatment with data:', updateData)
    
    // Update the treatment
    const result = await updateTreatment(body.id, updateData)
    
    if (!result.success) {
      console.error('❌ [API] Failed to update treatment:', result.error)
      return NextResponse.json(
        {
          success: false,
          source: result.source,
          error: result.error || 'Failed to update treatment'
        },
        { status: 500 }
      )
    }
    
    console.log('✅ [API] Treatment updated successfully:', result.treatment?.name)
    
    // Handle location settings if provided
    if (body.location_settings && Array.isArray(body.location_settings) && result.treatment) {
      console.log('🔄 [API] Processing location settings update:', body.location_settings.length)
      
      // TODO: Implement location settings update
      // For now, we'll just log them
      for (const locationSetting of body.location_settings) {
        if (locationSetting.is_available) {
          console.log(`📍 [API] Location ${locationSetting.location_id}: available, price: ${locationSetting.custom_price || 'default'}`)
        }
      }
    }
    
    return NextResponse.json({
      success: true,
      treatment: result.treatment,
      source: result.source
    })
    
  } catch (error) {
    console.error('❌ [API] Error in PUT /api/treatments:', error)
    return NextResponse.json(
      {
        success: false,
        source: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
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
          source: 'validation',
          error: 'Missing required parameter: id'
        },
        { status: 400 }
      )
    }
    
    console.log('🔄 [API] Deleting treatment with id:', id)
    
    // For spa systems, we typically do soft delete (set is_active = false)
    // instead of hard delete to preserve data integrity
    const result = await updateTreatment(id, { is_active: false })
    
    if (!result.success) {
      console.error('❌ [API] Failed to delete treatment:', result.error)
      return NextResponse.json(
        {
          success: false,
          source: result.source,
          error: result.error || 'Failed to delete treatment'
        },
        { status: 500 }
      )
    }
    
    console.log('✅ [API] Treatment soft deleted successfully')
    
    return NextResponse.json({
      success: true,
      source: result.source
    })
    
  } catch (error) {
    console.error('❌ [API] Error in DELETE /api/treatments:', error)
    return NextResponse.json(
      {
        success: false,
        source: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
