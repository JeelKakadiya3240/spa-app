import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()
    
    console.log('🔍 DEBUG: Checking database structure...')
    
    // Check if user_profiles table exists and has data
    const { data: userProfiles, error: userError } = await supabase
      .from('user_profiles')
      .select('*')
      .limit(5)
    
    if (userError) {
      console.error('❌ DEBUG: user_profiles table error:', userError)
      return NextResponse.json({
        success: false,
        error: 'user_profiles table error',
        details: userError
      })
    }
    
    // Check locations table
    const { data: locations, error: locationError } = await supabase
      .from('locations')
      .select('*')
      .limit(5)
    
    // Check treatments table
    const { data: treatments, error: treatmentError } = await supabase
      .from('treatments')
      .select('*')
      .limit(5)
    
    return NextResponse.json({
      success: true,
      tables: {
        user_profiles: {
          exists: !userError,
          count: userProfiles?.length || 0,
          sample: userProfiles?.slice(0, 2) || [],
          error: userError?.message
        },
        locations: {
          exists: !locationError,
          count: locations?.length || 0,
          sample: locations?.slice(0, 2) || [],
          error: locationError?.message
        },
        treatments: {
          exists: !treatmentError,
          count: treatments?.length || 0,
          sample: treatments?.slice(0, 2) || [],
          error: treatmentError?.message
        }
      }
    })
    
  } catch (error) {
    console.error('❌ DEBUG: Database check error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
