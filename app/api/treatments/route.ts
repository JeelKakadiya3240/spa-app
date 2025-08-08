import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Use environment variables directly for server-side API routes
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Create service role client for server-side operations
function createServiceRoleClient() {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables')
  }
  
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Test database connection
async function testDatabaseConnection(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('count')
      .limit(1)
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Mock treatments for fallback
const mockTreatments = [
  {
    id: '1',
    name: 'Classic European Facial',
    description: 'A relaxing facial treatment with deep cleansing and moisturizing',
    duration: 60,
    base_price: 120,
    treatment_categories: 'Facial Treatments',
    category_id: 'b3fbfe7c-0982-4a9e-b4e8-81c44bd4eeb3',
    is_active: true,
    consent_required: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: {
      id: 'b3fbfe7c-0982-4a9e-b4e8-81c44bd4eeb3',
      name: 'Facial Treatments',
      color: '#3B82F6'
    }
  },
  {
    id: '2',
    name: 'Swedish Massage',
    description: 'Full body relaxation massage with essential oils',
    duration: 90,
    base_price: 150,
    treatment_categories: 'Body Treatments',
    category_id: 'a2e8d5c1-1234-4567-8901-234567890abc',
    is_active: true,
    consent_required: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: {
      id: 'a2e8d5c1-1234-4567-8901-234567890abc',
      name: 'Body Treatments',
      color: '#10B981'
    }
  },
  {
    id: '3',
    name: 'Gel Manicure',
    description: 'Professional gel manicure with nail art options',
    duration: 45,
    base_price: 65,
    treatment_categories: 'Nail Services',
    category_id: 'c4f6e8a2-5678-9012-3456-789012345def',
    is_active: true,
    consent_required: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: {
      id: 'c4f6e8a2-5678-9012-3456-789012345def',
      name: 'Nail Services',
      color: '#8B5CF6'
    }
  }
]

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatments called')
    
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock treatments')
      return NextResponse.json({
        success: true,
        treatments: mockTreatments,
        source: 'mock',
        error: connectionTest.error
      })
    }
    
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
          price_adjustment,
          location:locations(id, name)
        )
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching treatments:', error)
      return NextResponse.json({
        success: true,
        treatments: mockTreatments,
        source: 'mock',
        error: error.message
      })
    }
    
    console.log(`✅ Loaded ${data?.length || 0} treatments from database`)
    
    return NextResponse.json({
      success: true,
      treatments: data || mockTreatments,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatments:', error)
    
    return NextResponse.json({
      success: true,
      treatments: mockTreatments,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatments called')
    
    const body = await request.json()
    console.log('📝 [API] Creating treatment with data:', body)

    // Validate required fields
    if (!body.name || !body.duration || !body.base_price) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Name, duration, and base_price are required' 
        },
        { status: 400 }
      )
    }

    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection unavailable'
        },
        { status: 500 }
      )
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .insert({
        name: body.name,
        description: body.description || '',
        duration: parseInt(body.duration),
        base_price: parseFloat(body.base_price),
        category_id: body.category_id,
        treatment_categories: body.treatment_categories || '',
        is_active: body.is_active !== undefined ? body.is_active : true,
        consent_required: body.consent_required || false,
        consent_text: body.consent_text || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error creating treatment:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message
        },
        { status: 500 }
      )
    }
    
    console.log('✅ Treatment created successfully')
    return NextResponse.json({
      success: true,
      treatment: data
    })
  } catch (error) {
    console.error('❌ [API] Error in POST /api/treatments:', error)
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

    // Validate required fields
    if (!body.id || !body.name || !body.duration || !body.base_price) {
      return NextResponse.json(
        { 
          success: false,
          error: 'ID, name, duration, and base_price are required' 
        },
        { status: 400 }
      )
    }

    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection unavailable'
        },
        { status: 500 }
      )
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatments')
      .update({
        name: body.name,
        description: body.description || '',
        duration: parseInt(body.duration),
        base_price: parseFloat(body.base_price),
        category_id: body.category_id,
        treatment_categories: body.treatment_categories || '',
        consent_required: body.consent_required || false,
        consent_text: body.consent_text || '',
        updated_at: new Date().toISOString()
      })
      .eq('id', body.id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error updating treatment:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message
        },
        { status: 500 }
      )
    }
    
    console.log('✅ Treatment updated successfully')
    return NextResponse.json({
      success: true,
      treatment: data
    })
  } catch (error) {
    console.error('❌ [API] Error in PUT /api/treatments:', error)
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
    console.log('🔍 [API] DELETE /api/treatments called')
    
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'ID is required' 
        },
        { status: 400 }
      )
    }

    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection unavailable'
        },
        { status: 500 }
      )
    }
    
    const supabase = createServiceRoleClient()
    
    // Soft delete by setting is_active = false
    const { data, error } = await supabase
      .from('treatments')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error deleting treatment:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message
        },
        { status: 500 }
      )
    }
    
    console.log('✅ Treatment deleted successfully')
    return NextResponse.json({
      success: true,
      treatment: data
    })
  } catch (error) {
    console.error('❌ [API] Error in DELETE /api/treatments:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete treatment' 
      },
      { status: 500 }
    )
  }
}
