import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'

export async function GET() {
  try {
    console.log('🔍 [DEBUG] Checking database connection...')
    
    const serviceClient = createServiceRoleClient()
    
    // Test basic connection
    const { data: connectionTest, error: connectionError } = await serviceClient
      .from('user_profiles')
      .select('count')
      .limit(1)
    
    if (connectionError) {
      console.error('❌ [DEBUG] Database connection failed:', connectionError)
      return NextResponse.json({
        success: false,
        connected: false,
        error: connectionError.message,
        details: connectionError
      })
    }
    
    console.log('✅ [DEBUG] Database connection successful')
    
    // Check key tables
    const tables = {
      user_profiles: { exists: false, count: 0 },
      locations: { exists: false, count: 0 },
      treatments: { exists: false, count: 0 },
      client_profiles: { exists: false, count: 0 }
    }
    
    // Check user_profiles table
    try {
      const { data: userProfiles, error: userError } = await serviceClient
        .from('user_profiles')
        .select('id')
        .limit(1)
      
      if (!userError) {
        const { count } = await serviceClient
          .from('user_profiles')
          .select('*', { count: 'exact', head: true })
        
        tables.user_profiles = { exists: true, count: count || 0 }
      }
    } catch (error) {
      console.warn('user_profiles table check failed:', error)
    }
    
    // Check locations table
    try {
      const { data: locations, error: locationError } = await serviceClient
        .from('locations')
        .select('id')
        .limit(1)
      
      if (!locationError) {
        const { count } = await serviceClient
          .from('locations')
          .select('*', { count: 'exact', head: true })
        
        tables.locations = { exists: true, count: count || 0 }
      }
    } catch (error) {
      console.warn('locations table check failed:', error)
    }
    
    // Check treatments table
    try {
      const { data: treatments, error: treatmentError } = await serviceClient
        .from('treatments')
        .select('id')
        .limit(1)
      
      if (!treatmentError) {
        const { count } = await serviceClient
          .from('treatments')
          .select('*', { count: 'exact', head: true })
        
        tables.treatments = { exists: true, count: count || 0 }
      }
    } catch (error) {
      console.warn('treatments table check failed:', error)
    }
    
    // Check client_profiles table
    try {
      const { data: clients, error: clientError } = await serviceClient
        .from('client_profiles')
        .select('id')
        .limit(1)
      
      if (!clientError) {
        const { count } = await serviceClient
          .from('client_profiles')
          .select('*', { count: 'exact', head: true })
        
        tables.client_profiles = { exists: true, count: count || 0 }
      }
    } catch (error) {
      console.warn('client_profiles table check failed:', error)
    }
    
    return NextResponse.json({
      success: true,
      connected: true,
      tables,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('❌ [DEBUG] Database check error:', error)
    return NextResponse.json({
      success: false,
      connected: false,
      error: error instanceof Error ? error.message : 'Unknown database error',
      details: error
    }, { status: 500 })
  }
}
