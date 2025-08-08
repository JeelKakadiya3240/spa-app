import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()

    // Test authentication system
    const authTests = []

    // Test 1: Check if we can get session (should be null for unauthenticated request)
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      
      authTests.push({
        test: 'Session Check',
        status: 'success',
        message: 'Session check working',
        hasSession: !!sessionData.session,
        error: sessionError?.message
      })
    } catch (err) {
      authTests.push({
        test: 'Session Check',
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
        hasSession: false
      })
    }

    // Test 2: Check if we can access user profiles table structure
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id')
        .limit(1)

      authTests.push({
        test: 'User Profiles Access',
        status: error ? 'error' : 'success',
        message: error ? error.message : 'Can access user profiles table',
        canAccess: !error
      })
    } catch (err) {
      authTests.push({
        test: 'User Profiles Access',
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
        canAccess: false
      })
    }

    // Test 3: Check environment variables
    const envTests = {
      supabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      supabaseServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY
    }

    authTests.push({
      test: 'Environment Variables',
      status: Object.values(envTests).every(Boolean) ? 'success' : 'error',
      message: Object.values(envTests).every(Boolean) ? 'All required env vars present' : 'Missing required env vars',
      details: envTests
    })

    const allAuthWorking = authTests.every(test => test.status === 'success')

    return NextResponse.json({
      status: allAuthWorking ? 'success' : 'warning',
      message: allAuthWorking ? 'Authentication system working correctly' : 'Some authentication issues detected',
      tests: authTests,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Auth debug error:', error)
    return NextResponse.json({
      status: 'error',
      message: 'Authentication check failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
}
