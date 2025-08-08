import { NextRequest, NextResponse } from 'next/server'
import { signIn } from '@/lib/auth'
import { createServiceRoleClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    
    if (!email || !password) {
      return NextResponse.json({
        success: false,
        error: 'Email and password are required',
        step: 'validation'
      })
    }

    console.log('🔍 DEBUG: Starting authentication debug for:', email)
    
    // First, let's check if we can connect to the database at all
    const serviceClient = createServiceRoleClient()
    
    console.log('🔍 DEBUG: Testing database connection...')
    const { data: connectionTest, error: connectionError } = await serviceClient
      .from('user_profiles')
      .select('count')
      .limit(1)
    
    if (connectionError) {
      console.error('❌ DEBUG: Database connection failed:', connectionError)
      return NextResponse.json({
        success: false,
        step: 'connection',
        error: connectionError.message,
        details: connectionError
      })
    }
    
    console.log('✅ DEBUG: Database connection successful')
    
    // Now test the actual authentication
    const result = await signIn(email, password)
    
    console.log('🔍 DEBUG: Authentication result:', {
      success: result.success,
      step: result.step,
      error: result.error
    })

    // Add some additional debug info
    if (!result.success && result.step === 'profile_check') {
      // Let's see what profiles actually exist
      const { data: allProfiles } = await serviceClient
        .from('user_profiles')
        .select('email, is_active, role, full_name')
        .limit(10)
      
      return NextResponse.json({
        ...result,
        debugInfo: {
          allProfiles: allProfiles || [],
          searchedEmail: email.toLowerCase().trim(),
          totalProfiles: allProfiles?.length || 0
        }
      })
    }

    return NextResponse.json(result)
    
  } catch (error) {
    console.error('❌ DEBUG: Auth debug failed:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      step: 'debug_error',
      details: error
    })
  }
}
