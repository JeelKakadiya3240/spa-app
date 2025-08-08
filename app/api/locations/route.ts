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
const mockLocations = [
  {
    id: "1",
    name: "Downtown Spa",
    slug: "downtown",
    address: "123 Main Street",
    city: "Downtown",
    state: "CA",
    zip_code: "90210",
    phone: "(555) 123-4567",
    email: "downtown@jsospa.com",
    description: "Our flagship location in the heart of downtown",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "2",
    name: "Wellness Center",
    slug: "wellness",
    address: "456 Oak Avenue",
    city: "Uptown",
    state: "CA",
    zip_code: "90211",
    phone: "(555) 234-5678",
    email: "wellness@jsospa.com",
    description: "Full-service wellness and spa center",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "3",
    name: "Resort Spa",
    slug: "resort",
    address: "789 Beach Boulevard",
    city: "Westside",
    state: "CA",
    zip_code: "90212",
    phone: "(555) 345-6789",
    email: "resort@jsospa.com",
    description: "Luxury resort spa experience",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/locations called')
    
    try {
      const supabase = createServiceRoleClient()
      
      const { data, error } = await supabase
        .from('locations')
        .select('*')
        .eq('is_active', true)
        .order('name')
      
      if (error) {
        console.warn('⚠️ Database error, using mock locations:', error.message)
        return NextResponse.json({
          success: true,
          locations: mockLocations,
          source: 'mock',
          error: error.message,
          count: mockLocations.length
        })
      }
      
      console.log(`✅ [API] Locations response prepared: {"locationsCount":${data?.length || 0},"source":"database"}`)
      
      return NextResponse.json({
        success: true,
        locations: data || [],
        source: 'database',
        count: data?.length || 0
      })
      
    } catch (dbError) {
      console.warn('⚠️ Database connection failed, using mock locations:', dbError)
      return NextResponse.json({
        success: true,
        locations: mockLocations,
        source: 'mock',
        error: dbError instanceof Error ? dbError.message : 'Database connection failed',
        count: mockLocations.length
      })
    }
    
  } catch (error) {
    console.error('❌ [API] Error in locations endpoint:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      locations: mockLocations,
      source: 'error',
      count: mockLocations.length
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('🔍 [API] POST /api/locations called with:', body.name)
    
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

    if (!body.slug || typeof body.slug !== 'string') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Slug is required and must be a string' 
        },
        { status: 400 }
      )
    }

    try {
      const supabase = createServiceRoleClient()
      
      const locationData = {
        name: body.name.trim(),
        slug: body.slug.trim().toLowerCase(),
        address: body.address?.trim() || '',
        city: body.city?.trim() || '',
        state: body.state?.trim() || '',
        zip_code: body.zip_code?.trim() || '',
        phone: body.phone?.trim() || '',
        email: body.email?.trim() || '',
        description: body.description?.trim() || '',
        is_active: body.is_active !== undefined ? body.is_active : true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      const { data, error } = await supabase
        .from('locations')
        .insert(locationData)
        .select()
        .single()

      if (error) {
        console.error('❌ Database error creating location:', error)
        return NextResponse.json(
          { 
            success: false,
            error: error.message || 'Failed to create location'
          },
          { status: 500 }
        )
      }

      console.log('✅ [API] Location created successfully:', data?.id)
      return NextResponse.json({
        success: true,
        location: data,
        source: 'database',
        message: 'Location created successfully'
      }, { status: 201 })
      
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError)
      return NextResponse.json(
        { 
          success: false,
          error: 'Database connection failed. Cannot create location.'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('❌ [API] Error creating location:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
