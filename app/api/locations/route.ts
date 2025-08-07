import { NextRequest, NextResponse } from 'next/server'
import { getLocations, createLocation, updateLocation, deleteLocation } from '@/lib/locations'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/locations called')

    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get('active') === 'true'

    // Get locations
    const locationsResult = await getLocations()
    
    // Filter active only if requested
    let locations = locationsResult.locations || []
    if (activeOnly) {
      locations = locations.filter(location => location.is_active)
    }

    const response = {
      success: locationsResult.success,
      locations: locations,
      source: locationsResult.source,
      error: locationsResult.error,
      metadata: {
        total: locations.length,
        active: locations.filter(l => l.is_active).length,
        source: locationsResult.source,
        timestamp: new Date().toISOString()
      }
    }

    console.log('✅ [API] Locations response prepared:', {
      locationsCount: response.locations.length,
      source: response.source
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error('❌ [API] Error in GET /api/locations:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        locations: [],
        source: 'error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 [API] POST /api/locations called')

    const body = await request.json()
    const result = await createLocation(body)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Location created successfully')
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('❌ [API] Error in POST /api/locations:', error)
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
    console.log('🔍 [API] PUT /api/locations called')

    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Location ID is required',
          source: 'error'
        },
        { status: 400 }
      )
    }

    const result = await updateLocation(id, updates)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Location updated successfully')
    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ [API] Error in PUT /api/locations:', error)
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
    console.log('🔍 [API] DELETE /api/locations called')

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Location ID is required',
          source: 'error'
        },
        { status: 400 }
      )
    }

    const result = await deleteLocation(id)

    if (!result.success) {
      return NextResponse.json(result, { status: 400 })
    }

    console.log('✅ [API] Location deleted successfully')
    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ [API] Error in DELETE /api/locations:', error)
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
