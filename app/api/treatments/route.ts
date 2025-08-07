import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'
import { getTreatments } from '@/lib/treatments'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatments called')
    
    const result = await getTreatments()
    
    if (!result.success) {
      console.error('❌ [API] Failed to get treatments:', result.error)
      return NextResponse.json({
        success: false,
        error: result.error,
        treatments: [],
        source: 'error'
      }, { status: 500 })
    }
    
    console.log(`✅ [API] Treatments response prepared: {"treatmentsCount":${result.treatments?.length || 0},"source":"${result.source}"}`)
    
    return NextResponse.json({
      success: true,
      treatments: result.treatments || [],
      source: result.source,
      count: result.treatments?.length || 0
    })
    
  } catch (error) {
    console.error('❌ [API] Error in treatments endpoint:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      treatments: [],
      source: 'error'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('🔍 [API] POST /api/treatments called with:', body.name)
    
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
    const requiredFields = ['name', 'base_price', 'duration', 'category_id']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json({
          success: false,
          source: 'validation',
          error: `Missing required field: ${field}`
        }, { status: 400 })
      }
    }
    
    const supabase = createServiceRoleClient()
    
    // Prepare treatment data
    const treatmentData = {
      name: body.name,
      description: body.description || '',
      base_price: parseFloat(body.base_price),
      duration: parseInt(body.duration),
      category_id: body.category_id,
      requires_consent: body.requires_consent || false,
      consent_text: body.consent_text || '',
      is_active: body.is_active !== undefined ? body.is_active : true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    
    console.log('🔄 [API] Creating treatment with data:', treatmentData)
    
    // Create the treatment
    const { data: treatment, error: treatmentError } = await supabase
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
    
    if (treatmentError) {
      console.error('❌ [API] Database error creating treatment:', treatmentError)
      return NextResponse.json({
        success: false,
        source: 'database',
        error: treatmentError.message
      }, { status: 500 })
    }
    
    // Handle location settings if provided
    if (body.location_settings && Array.isArray(body.location_settings) && body.location_settings.length > 0) {
      console.log('🔄 [API] Creating location settings:', body.location_settings.length)
      
      // Prepare location settings data
      const locationSettingsData = body.location_settings.map((setting: any) => ({
        treatment_id: treatment.id,
        location_id: setting.location_id,
        is_available: setting.is_available || false,
        custom_price: setting.custom_price || null,
        price_adjustment: setting.price_adjustment || 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }))
      
      // Insert location settings
      const { error: locationError } = await supabase
        .from('treatment_location_settings')
        .insert(locationSettingsData)
      
      if (locationError) {
        console.error('❌ [API] Database error creating location settings:', locationError)
        // Don't fail the entire operation, just log the error
        console.warn('⚠️ [API] Treatment created but location settings failed')
      } else {
        console.log('✅ [API] Location settings created successfully')
      }
    }
    
    // Map the response data
    const mappedTreatment = {
      ...treatment,
      treatment_categories: treatment.category_id || '',
      consent_required: treatment.requires_consent || false,
    }
    
    console.log('✅ [API] Treatment created successfully:', mappedTreatment.name)
    
    return NextResponse.json({
      success: true,
      treatment: mappedTreatment,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error creating treatment:', error)
    
    return NextResponse.json({
      success: false,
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
    if (body.category_id !== undefined) updateData.category_id = body.category_id
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.requires_consent !== undefined) updateData.requires_consent = body.requires_consent
    if (body.consent_text !== undefined) updateData.consent_text = body.consent_text
    
    console.log('🔄 [API] Updating treatment with data:', updateData)
    console.log('🔄 [API] Treatment ID:', body.id)
    
    // Update the treatment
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
    
    // Handle location settings update if provided
    if (body.location_settings && Array.isArray(body.location_settings)) {
      console.log('🔄 [API] Updating location settings:', body.location_settings.length)
      
      // First, delete existing location settings
      const { error: deleteError } = await supabase
        .from('treatment_location_settings')
        .delete()
        .eq('treatment_id', body.id)
      
      if (deleteError) {
        console.error('❌ [API] Error deleting existing location settings:', deleteError)
      } else {
        console.log('✅ [API] Existing location settings deleted')
      }
      
      // Insert new location settings if any are provided
      if (body.location_settings.length > 0) {
        const locationSettingsData = body.location_settings.map((setting: any) => ({
          treatment_id: body.id,
          location_id: setting.location_id,
          is_available: setting.is_available || false,
          custom_price: setting.custom_price || null,
          price_adjustment: setting.price_adjustment || 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }))
        
        const { error: insertError } = await supabase
          .from('treatment_location_settings')
          .insert(locationSettingsData)
        
        if (insertError) {
          console.error('❌ [API] Error inserting new location settings:', insertError)
        } else {
          console.log('✅ [API] New location settings inserted')
        }
      }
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
    
    // Also soft delete location settings
    const { error: locationError } = await supabase
      .from('treatment_location_settings')
      .update({ 
        is_available: false,
        updated_at: new Date().toISOString()
      })
      .eq('treatment_id', id)
    
    if (locationError) {
      console.error('❌ [API] Error updating location settings:', locationError)
      // Don't fail the operation, just log the error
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
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
