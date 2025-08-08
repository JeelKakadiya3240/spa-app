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

// Mock categories with proper UUIDs for fallback
const mockCategories = [
  {
    id: 'b3fbfe7c-0982-4a9e-b4e8-81c44bd4eeb3',
    name: 'Facial Treatments',
    description: 'Professional facial and skincare treatments',
    color: '#3B82F6',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'a2e8d5c1-1234-4567-8901-234567890abc',
    name: 'Body Treatments',
    description: 'Full body massage and wellness treatments',
    color: '#10B981',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'c4f6e8a2-5678-9012-3456-789012345def',
    name: 'Nail Services',
    description: 'Manicure, pedicure, and nail care services',
    color: '#8B5CF6',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'd5g7f9b3-6789-0123-4567-890123456ghi',
    name: 'Hair Services',
    description: 'Hair styling, cutting, and treatment services',
    color: '#F59E0B',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'e6h8g0c4-7890-1234-5678-901234567jkl',
    name: 'Wellness Therapies',
    description: 'Holistic wellness and therapeutic treatments',
    color: '#EF4444',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatment-categories called')
    
    // Test database connection first
    const connectionTest = await testDatabaseConnection()
    
    if (!connectionTest.success) {
      console.warn('⚠️ Database unavailable, using mock treatment categories')
      return NextResponse.json({
        success: true,
        categories: mockCategories,
        source: 'mock',
        error: connectionTest.error
      })
    }
    
    const supabase = createServiceRoleClient()
    
    const { data, error } = await supabase
      .from('treatment_categories')
      .select('*')
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('❌ Database error fetching treatment categories:', error)
      return NextResponse.json({
        success: true,
        categories: mockCategories,
        source: 'mock',
        error: error.message
      })
    }
    
    console.log(`✅ Loaded ${data?.length || 0} treatment categories from database`)
    
    return NextResponse.json({
      success: true,
      categories: data || mockCategories,
      source: 'database'
    })
    
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatment-categories:', error)
    
    return NextResponse.json({
      success: true,
      categories: mockCategories,
      source: 'mock',
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatment-categories called')
    
    const body = await request.json()
    console.log('📝 [API] Creating category with data:', body)

    // Validate required fields
    if (!body.name) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Name is required' 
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
      .from('treatment_categories')
      .insert({
        name: body.name,
        description: body.description || '',
        color: body.color || '#3B82F6',
        is_active: body.is_active !== undefined ? body.is_active : true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error creating treatment category:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message
        },
        { status: 500 }
      )
    }
    
    console.log('✅ Treatment category created successfully')
    return NextResponse.json({
      success: true,
      category: data
    })
  } catch (error) {
    console.error('❌ [API] Error in POST /api/treatment-categories:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create treatment category' 
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log('🔍 [API] PUT /api/treatment-categories called')
    
    const body = await request.json()
    console.log('📝 [API] Updating category with data:', body)

    // Validate required fields
    if (!body.id || !body.name) {
      return NextResponse.json(
        { 
          success: false,
          error: 'ID and name are required' 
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
      .from('treatment_categories')
      .update({
        name: body.name,
        description: body.description || '',
        color: body.color || '#3B82F6',
        updated_at: new Date().toISOString()
      })
      .eq('id', body.id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error updating treatment category:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message
        },
        { status: 500 }
      )
    }
    
    console.log('✅ Treatment category updated successfully')
    return NextResponse.json({
      success: true,
      category: data
    })
  } catch (error) {
    console.error('❌ [API] Error in PUT /api/treatment-categories:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update treatment category' 
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log('🔍 [API] DELETE /api/treatment-categories called')
    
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
      .from('treatment_categories')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ Database error deleting treatment category:', error)
      return NextResponse.json(
        { 
          success: false,
          error: error.message
        },
        { status: 500 }
      )
    }
    
    console.log('✅ Treatment category deleted successfully')
    return NextResponse.json({
      success: true,
      category: data
    })
  } catch (error) {
    console.error('❌ [API] Error in DELETE /api/treatment-categories:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete treatment category' 
      },
      { status: 500 }
    )
  }
}
