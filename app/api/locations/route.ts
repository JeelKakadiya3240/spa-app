import { NextRequest, NextResponse } from 'next/server'
import { getLocations } from '@/lib/locations'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API] GET /api/locations called')
    
    const result = await getLocations()
    
    if (!result.success) {
      console.error('❌ [API] Failed to get locations:', result.error)
      return NextResponse.json({
        success: false,
        error: result.error,
        locations: [],
        source: 'error'
      }, { status: 500 })
    }
    
    console.log(`✅ [API] Locations response prepared: {"locationsCount":${result.locations?.length || 0},"source":"${result.source}"}`)
    
    return NextResponse.json({
      success: true,
      locations: result.locations || [],
      source: result.source,
      count: result.locations?.length || 0
    })
    
  } catch (error) {
    console.error('❌ [API] Error in locations endpoint:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      locations: [],
      source: 'error'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('🔍 [API] POST /api/locations called with:', body.name)
    
    // This would implement location creation
    // For now, return a mock response
    return NextResponse.json({
      success: true,
      message: 'Location creation not yet implemented',
      location: {
        id: `mock-${Date.now()}`,
        ...body,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    })
    
  } catch (error) {
    console.error('❌ [API] Error creating location:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
