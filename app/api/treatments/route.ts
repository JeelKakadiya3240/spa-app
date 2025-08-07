import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeCategories = searchParams.get('include_categories') === 'true'
    
    console.log('🔍 [API] GET /api/treatments called')
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.warn('⚠️ [API] Database unavailable, using mock data')
      return NextResponse.json({
        success: true,
        treatments: [],
        source: 'mock',
        error: connectionTest.error
      })
    }
    
    const supabase = createServiceRoleClient()
    
    // Get treatments with categories
    const { data, error } = await supabase
      .from('treatments')
      .select(`
        *,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .order('name')
    
    if (error) {
      console.error('❌ [API] Database error fetching treatments:', error)
      return NextResponse.json({
        success: false,
        treatments: [],
        source: 'database',
        error: error.message
      }, { status: 500 })
    }
    
    // Map the data to ensure proper structure
    const mappedTreatments = (data || []).map(treatment => ({
      ...treatment,
      treatment_categories: treatment.category_id || '',
      consent_required: treatment.requires_consent || false,
    }))
    
    let categories = []
    if (includeCategories) {
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('treatment_categories')
        .select('*')
        .order('name')
      
      if (!categoriesError) {
        categories = categoriesData || []
      }
    }
    
    console.log(`✅ [API] Returning ${mappedTreatments.length} treatments from database`)
    
    return NextResponse.json({
      success: true,
      treatments: mappedTreatments,
      categories: categories,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatments:', error)
    return NextResponse.json({
      success: false,
      treatments: [],
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatments called')
    
    const body = await request.json()
    console.log('📝 [API] Create treatment data:', body)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.error('❌ [API] Database unavailable for create operation')
      return NextResponse.json({
        success: false,
        source: 'database',
        error: 'Database connection unavailable'
      }, { status: 503 })
    }
    
    // Validate required fields
    if (!body.name || !body.base_price || !body.duration) {
      return NextResponse.json({
        success: false,
        source: 'validation',
        error: 'Missing required fields: name, base_price, duration'
      }, { status: 400 })
    }
    
    const supabase = createServiceRoleClient()
    
    // Prepare treatment data for creation
    const treatmentData = {
      name: body.name,
      description: body.description || '',
      base_price: parseFloat(body.base_price),
      duration: parseInt(body.duration),
      category_id: body.treatment_categories || null,
      is_active: body.is_active !== false,
      requires_consent: body.consent_required || false,
      consent_text: body.consent_text || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    
    console.log('🔄 [API] Creating treatment with data:', treatmentData)
    
    const { data, error } = await supabase
      .from('treatments')
      .insert(treatmentData)
      .select(`
        *,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .single()
    
    if (error) {
      console.error('❌ [API] Database error creating treatment:', error)
      return NextResponse.json({
        success: false,
        source: 'database',
        error: error.message
      }, { status: 500 })
    }
    
    // Map the response data
    const mappedTreatment = {
      ...data,
      treatment_categories: data.category_id || '',
      consent_required: data.requires_consent || false,
    }
    
    console.log('✅ [API] Treatment created successfully:', mappedTreatment.name)
    
    return NextResponse.json({
      success: true,
      treatment: mappedTreatment,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error in POST /api/treatments:', error)
    return NextResponse.json({
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log('🔍 [API] PUT /api/treatments called')
    
    const body = await request.json()
    console.log('📝 [API] Update treatment data:', body)
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.error('❌ [API] Database unavailable for update operation')
      return NextResponse.json({
        success: false,
        source: 'database',
        error: 'Database connection unavailable'
      }, { status: 503 })
    }
    
    // Validate required fields
    if (!body.id) {
      return NextResponse.json({
        success: false,
        source: 'validation',
        error: 'Missing required field: id'
      }, { status: 400 })
    }
    
    const supabase = createServiceRoleClient()
    
    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }
    
    if (body.name !== undefined) updateData.name = body.name
    if (body.description !== undefined) updateData.description = body.description
    if (body.base_price !== undefined) updateData.base_price = parseFloat(body.base_price)
    if (body.duration !== undefined) updateData.duration = parseInt(body.duration)
    if (body.treatment_categories !== undefined) updateData.category_id = body.treatment_categories
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.consent_required !== undefined) updateData.requires_consent = body.consent_required
    if (body.consent_text !== undefined) updateData.consent_text = body.consent_text
    
    console.log('🔄 [API] Updating treatment with data:', updateData)
    console.log('🔄 [API] Treatment ID:', body.id)
    
    const { data, error } = await supabase
      .from('treatments')
      .update(updateData)
      .eq('id', body.id)
      .select(`
        *,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .single()
    
    if (error) {
      console.error('❌ [API] Database error updating treatment:', error)
      return NextResponse.json({
        success: false,
        source: 'database',
        error: error.message,
        details: {
          updateData,
          treatmentId: body.id,
          originalError: error
        }
      }, { status: 500 })
    }
    
    if (!data) {
      console.error('❌ [API] No data returned from update operation')
      return NextResponse.json({
        success: false,
        source: 'database',
        error: 'No data returned from update operation'
      }, { status: 404 })
    }
    
    // Map the response data
    const mappedTreatment = {
      ...data,
      treatment_categories: data.category_id || '',
      consent_required: data.requires_consent || false,
    }
    
    console.log('✅ [API] Treatment updated successfully:', mappedTreatment.name)
    
    return NextResponse.json({
      success: true,
      treatment: mappedTreatment,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error in PUT /api/treatments:', error)
    return NextResponse.json({
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log('🔍 [API] DELETE /api/treatments called')
    
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json({
        success: false,
        source: 'validation',
        error: 'Missing required parameter: id'
      }, { status: 400 })
    }
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    if (!connectionTest.success) {
      console.error('❌ [API] Database unavailable for delete operation')
      return NextResponse.json({
        success: false,
        source: 'database',
        error: 'Database connection unavailable'
      }, { status: 503 })
    }
    
    const supabase = createServiceRoleClient()
    
    console.log('🔄 [API] Soft deleting treatment with id:', id)
    
    // Soft delete by setting is_active = false
    const { data, error } = await supabase
      .from('treatments')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select('*')
      .single()
    
    if (error) {
      console.error('❌ [API] Database error deleting treatment:', error)
      return NextResponse.json({
        success: false,
        source: 'database',
        error: error.message
      }, { status: 500 })
    }
    
    console.log('✅ [API] Treatment soft deleted successfully')
    
    return NextResponse.json({
      success: true,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error in DELETE /api/treatments:', error)
    return NextResponse.json({
      success: false,
      source: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
