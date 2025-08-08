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
const mockCategories = [
  {
    id: "ba6386bf-fb1b-49e1-8045-d2428090ad64",
    name: "Facial Treatments",
    description: "Face care and rejuvenation treatments",
    color: "#3B82F6",
    icon: "✨",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "c7d4e8f2-3a1b-4c5d-9e8f-1a2b3c4d5e6f",
    name: "Body Treatments",
    description: "Full body wellness and relaxation",
    color: "#10B981",
    icon: "🌿",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "b3fbfe7c-0982-4a9e-b4e8-81c44bd4eeb3",
    name: "Massage Therapy",
    description: "Therapeutic massage services",
    color: "#8B5CF6",
    icon: "💆",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "d8e9f1a2-4b5c-6d7e-8f9a-2b3c4d5e6f7a",
    name: "Wellness Packages",
    description: "Combined treatment packages",
    color: "#F59E0B",
    icon: "📦",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/treatment-categories called')
    
    // Try to connect to database
    try {
      const supabase = createServiceRoleClient()
      
      const { data, error } = await supabase
        .from('treatment_categories')
        .select('*')
        .eq('is_active', true)
        .order('name')
      
      if (error) {
        console.warn('⚠️ Database error, using mock categories:', error.message)
        return NextResponse.json({
          success: true,
          categories: mockCategories,
          source: 'mock',
          error: error.message,
          count: mockCategories.length
        })
      }
      
      console.log(`✅ Loaded ${data?.length || 0} treatment categories from database`)
      return NextResponse.json({
        success: true,
        categories: data || [],
        source: 'database',
        count: data?.length || 0
      })
      
    } catch (dbError) {
      console.warn('⚠️ Database connection failed, using mock categories:', dbError)
      return NextResponse.json({
        success: true,
        categories: mockCategories,
        source: 'mock',
        error: dbError instanceof Error ? dbError.message : 'Database connection failed',
        count: mockCategories.length
      })
    }
    
  } catch (error) {
    console.error('❌ [API] Error in GET /api/treatment-categories:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch treatment categories',
        categories: mockCategories,
        source: 'error',
        count: mockCategories.length
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/treatment-categories called')
    
    const body = await request.json()
    console.log('📝 [API] Creating category with data:', body)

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

    if (!body.color || typeof body.color !== 'string') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Color is required and must be a string' 
        },
        { status: 400 }
      )
    }

    try {
      const supabase = createServiceRoleClient()
      
      const categoryData = {
        name: body.name.trim(),
        description: body.description?.trim() || '',
        color: body.color,
        icon: body.icon?.trim() || '',
        is_active: body.is_active !== undefined ? body.is_active : true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      const { data, error } = await supabase
        .from('treatment_categories')
        .insert(categoryData)
        .select()
        .single()

      if (error) {
        console.error('❌ Database error creating category:', error)
        return NextResponse.json(
          { 
            success: false,
            error: error.message || 'Failed to create treatment category'
          },
          { status: 500 }
        )
      }

      console.log('✅ [API] Treatment category created successfully:', data?.id)
      return NextResponse.json({
        success: true,
        category: data,
        source: 'database',
        message: 'Treatment category created successfully'
      }, { status: 201 })
      
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError)
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection failed. Cannot create category.'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('❌ [API] Error creating treatment category:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create treatment category' 
      },
      { status: 500 }
    )
  }
}
