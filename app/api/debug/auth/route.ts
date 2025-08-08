import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()

    // Test authentication system
    const authTests = []

    // Test session retrieval
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      
      authTests.push({
        test: 'session_check',
        status: sessionError ? 'error' : 'ok',
        details: session ? 'Active session found' : 'No active session',
        error: sessionError?.message
      })
    } catch (err) {
      authTests.push({
        test: 'session_check',
        status: 'error',
        details: 'Session check failed',
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    // Test user profile access
    try {
      const { data: profiles, error: profileError } = await supabase
        .from('user_profiles')
        .select('id, email, full_name, role')
        .limit(1)

      authTests.push({
        test: 'profile_access',
        status: profileError ? 'error' : 'ok',
        details: profiles && profiles.length > 0 ? 'User profiles accessible' : 'No user profiles found',
        error: profileError?.message
      })
    } catch (err) {
      authTests.push({
        test: 'profile_access',
        status: 'error',
        details: 'Profile access failed',
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    const hasErrors = authTests.some(test => test.status === 'error')

    return NextResponse.json({
      status: hasErrors ? 'error' : 'success',
      message: hasErrors ? 'Authentication issues detected' : 'Authentication system is working properly',
      details: {
        tests: authTests
      }
    })

  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'Authentication check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
