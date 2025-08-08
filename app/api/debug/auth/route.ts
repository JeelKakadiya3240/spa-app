import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({
        success: false,
        error: 'Email and password are required',
        step: 'validation'
      }, { status: 400 })
    }

    console.log('🔐 [DEBUG API] Testing authentication for:', email.toLowerCase().trim())

    // Use service role client to check if user profile exists
    const serviceClient = createServiceRoleClient()
    
    // Step 1: Check if user profile exists
    const { data: profile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .eq('is_active', true)
      .maybeSingle()

    if (profileError) {
      console.error('❌ [DEBUG API] Profile check error:', profileError)
      return NextResponse.json({
        success: false,
        error: 'Database error during profile check',
        step: 'profile_check',
        details: profileError
      })
    }

    if (!profile) {
      console.log('❌ [DEBUG API] No user profile found for:', email)
      
      // Get all available emails for debugging
      const { data: allProfiles } = await serviceClient
        .from('user_profiles')
        .select('email, is_active, role, full_name')
        .limit(10)

      return NextResponse.json({
        success: false,
        error: 'User profile not found or inactive',
        step: 'profile_check',
        debugInfo: {
          searchedEmail: email.toLowerCase().trim(),
          totalProfiles: allProfiles?.length || 0,
          allProfiles: allProfiles || []
        },
        suggestion: 'Check if email matches exactly or if user exists and is active in user_profiles table'
      })
    }

    console.log('✅ [DEBUG API] Profile found:', { 
      id: profile.id, 
      email: profile.email, 
      role: profile.role,
      is_active: profile.is_active 
    })

    // For debug purposes, we'll just return success if profile exists
    // The actual password validation happens in the client-side auth
    return NextResponse.json({
      success: true,
      user: profile,
      step: 'complete',
      message: 'User profile found and active'
    })

  } catch (error) {
    console.error('❌ [DEBUG API] Auth debug error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown server error',
      step: 'server_error',
      details: error
    }, { status: 500 })
  }
}

export async function GET() {
  try {
    // Simple health check for the auth system
    const serviceClient = createServiceRoleClient()
    
    // Test database connection
    const { data, error } = await serviceClient
      .from('user_profiles')
      .select('count')
      .limit(1)
    
    if (error) {
      return NextResponse.json({
        success: false,
        error: 'Database connection failed',
        details: error
      }, { status: 500 })
    }
    
    return NextResponse.json({
      success: true,
      message: 'Authentication debug API is working',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
