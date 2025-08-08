import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()

    // Test RLS policies on key tables
    const rlsTests = []

    // Test user_profiles table
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, email, role')
        .limit(1)

      rlsTests.push({
        table: 'user_profiles',
        status: error ? 'error' : 'success',
        message: error ? error.message : 'RLS working correctly',
        canRead: !error && data !== null
      })
    } catch (err) {
      rlsTests.push({
        table: 'user_profiles',
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
        canRead: false
      })
    }

    // Test locations table
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name')
        .limit(1)

      rlsTests.push({
        table: 'locations',
        status: error ? 'error' : 'success',
        message: error ? error.message : 'RLS working correctly',
        canRead: !error && data !== null
      })
    } catch (err) {
      rlsTests.push({
        table: 'locations',
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
        canRead: false
      })
    }

    // Test treatments table
    try {
      const { data, error } = await supabase
        .from('treatments')
        .select('id, name')
        .limit(1)

      rlsTests.push({
        table: 'treatments',
        status: error ? 'error' : 'success',
        message: error ? error.message : 'RLS working correctly',
        canRead: !error && data !== null
      })
    } catch (err) {
      rlsTests.push({
        table: 'treatments',
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
        canRead: false
      })
    }

    const allRlsWorking = rlsTests.every(test => test.status === 'success')

    return NextResponse.json({
      status: allRlsWorking ? 'success' : 'warning',
      message: allRlsWorking ? 'All RLS policies working correctly' : 'Some RLS issues detected',
      policies: rlsTests,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('RLS debug error:', error)
    return NextResponse.json({
      status: 'error',
      message: 'RLS check failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
}
