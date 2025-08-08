import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Create service role client directly in the API route
function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for server-side operations')
  }
  
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Mock data for fallback
const mockTreatments = [
  {
    id: "1",
    name: "Relaxing Swedish Massage",
    description: "A gentle, relaxing massage using long strokes and kneading techniques",
    duration: 60,
    base_price: 120.00,
    treatment_categories: "Massage Therapy",
    category_id: "b3fbfe7c-0982-4a9e-b4e8-81c44bd4eeb3",
    is_active: true,
    consent_required: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: {
      id: "b3fbfe7c-0982-4a9e-b4e8-81c44bd4eeb3",
      name: "Massage Therapy",
      color: "#8B5CF6"
    },
    location_settings: [
      {
        location_id: "1",
        location_name: "Downtown Spa",
        is_available: true,
        custom_price: null,
        price_adjustment: 0
      },
      {
        location_id: "2",
        location_name: "Wellness Center",
        is_available: true,
        custom_price: 130.00,
        price_adjustment: 10
      }
    ]
  }
]

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatments called')
    
    try {
      const supabase = createServiceRoleClient()
      
      const { data, error } = await supabase
        .from('treatments')
        .select(`
          *,
          category:treatment_categories(id, name, color),
          location_settings:treatment_location_settings(
            location_id,
            is_available,
            custom_price,
            location:locations(id, name)
          )
        `)
        .eq('is_active', true)
        .order('name')
      
      if (error) {
        console.warn('⚠️ Database error, using mock treatments:', error.message)
        return NextResponse.json({
          success: true,
          treatments: mockTreatments,
          source: 'mock',
          error: error.message,
          count: mockTreatments.length
        })
      }
      
      // Transform the data to match expected format
      const transformedTreatments = (data || []).map(treatment => ({
        ...treatment,
        location_settings: (treatment.location_settings || []).map((ls: any) => ({
          location_id: ls.location_id,
          location_name: ls.location?.name,
          is_available: ls.is_available,
          custom_price: ls.custom_price,
          price_adjustment: ls.custom_price ? ls.custom_price - treatment.base_price : 0,
          location: ls.location
        }))
      }))
      
      console.log(`✅ Loaded ${transformedTreatments.length} treatments from database`)
      
      return NextResponse.json({
        success: true,
        treatments: transformedTreatments,
        source: 'database',
        count: transformedTreatments.length
      })
      
    } catch (dbError) {
      console.warn('⚠️ Database connection failed, using mock treatments:', dbError)
      return NextResponse.json({
        success: true,
        treatments: mockTreatments,
        source: 'mock',
        error: dbError instanceof Error ? dbError.message : 'Database connection failed',
        count: mockTreatments.length
      })
    }
    
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatments:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch treatments',
        treatments: mockTreatments,
        source: 'error',
        count: mockTreatments.length
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatments called')
    
    const body = await request.json()
    console.log('📝 [API] Creating treatment with data:', body)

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

    if (!body.base_price || typeof body.base_price !== 'number' || body.base_price < 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Base price is required and must be a positive number' 
        },
        { status: 400 }
      )
    }

    if (!body.duration || typeof body.duration !== 'number' || body.duration < 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Duration is required and must be a positive number' 
        },
        { status: 400 }
      )
    }

    try {
      const supabase = createServiceRoleClient()
      
      const treatmentData = {
        name: body.name.trim(),
        description: body.description?.trim() || '',
        duration: body.duration,
        base_price: body.base_price,
        category_id: body.category_id || null,
        treatment_categories: body.treatment_categories || '',
        is_active: body.is_active !== undefined ? body.is_active : true,
        consent_required: body.consent_required || false,
        consent_text: body.consent_text?.trim() || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      const { data, error } = await supabase
        .from('treatments')
        .insert(treatmentData)
        .select(`
          *,
          category:treatment_categories(id, name, color)
        `)
        .single()

      if (error) {
        console.error('❌ Database error creating treatment:', error)
        return NextResponse.json(
          { 
            success: false,
            error: error.message || 'Failed to create treatment'
          },
          { status: 500 }
        )
      }

      console.log('✅ [API] Treatment created successfully:', data?.id)
      return NextResponse.json({
        success: true,
        treatment: { ...data, location_settings: [] },
        source: 'database',
        message: 'Treatment created successfully'
      }, { status: 201 })
      
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError)
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection failed. Cannot create treatment.'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('❌ [API] Error creating treatment:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create treatment' 
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log('🔍 [API] PUT /api/treatments called')
    
    const body = await request.json()
    console.log('📝 [API] Updating treatment with data:', body)

    if (!body.id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Treatment ID is required for updates' 
        },
        { status: 400 }
      )
    }

    try {
      const supabase = createServiceRoleClient()
      
      const updateData: any = {
        updated_at: new Date().toISOString()
      }
      
      if (body.name !== undefined) updateData.name = body.name.trim()
      if (body.description !== undefined) updateData.description = body.description.trim()
      if (body.duration !== undefined) updateData.duration = body.duration
      if (body.base_price !== undefined) updateData.base_price = body.base_price
      if (body.category_id !== undefined) updateData.category_id = body.category_id
      if (body.treatment_categories !== undefined) updateData.treatment_categories = body.treatment_categories
      if (body.is_active !== undefined) updateData.is_active = body.is_active
      if (body.consent_required !== undefined) updateData.consent_required = body.consent_required
      if (body.consent_text !== undefined) updateData.consent_text = body.consent_text.trim()

      const { data, error } = await supabase
        .from('treatments')
        .update(updateData)
        .eq('id', body.id)
        .select(`
          *,
          category:treatment_categories(id, name, color),
          location_settings:treatment_location_settings(
            location_id,
            is_available,
            custom_price,
            location:locations(id, name)
          )
        `)
        .single()

      if (error) {
        console.error('❌ Database error updating treatment:', error)
        return NextResponse.json(
          { 
            success: false,
            error: error.message || 'Failed to update treatment'
          },
          { status: 500 }
        )
      }

      console.log('✅ [API] Treatment updated successfully:', data?.id)
      return NextResponse.json({
        success: true,
        treatment: data,
        source: 'database',
        message: 'Treatment updated successfully'
      })
      
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError)
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection failed. Cannot update treatment.'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('❌ [API] Error updating treatment:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update treatment' 
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    console.log('🔍 [API] DELETE /api/treatments called for ID:', id)

    if (!id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Treatment ID is required for deletion' 
        },
        { status: 400 }
      )
    }

    try {
      const supabase = createServiceRoleClient()
      
      // Soft delete by setting is_active = false
      const { error } = await supabase
        .from('treatments')
        .update({ 
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)

      if (error) {
        console.error('❌ Database error deleting treatment:', error)
        return NextResponse.json(
          { 
            success: false,
            error: error.message || 'Failed to delete treatment'
          },
          { status: 500 }
        )
      }

      console.log('✅ [API] Treatment deleted successfully:', id)
      return NextResponse.json({
        success: true,
        source: 'database',
        message: 'Treatment deleted successfully'
      })
      
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError)
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection failed. Cannot delete treatment.'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('❌ [API] Error deleting treatment:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete treatment' 
      },
      { status: 500 }
    )
  }
}
