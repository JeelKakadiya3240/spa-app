import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()

    // Test RLS policies on key tables
    const rlsTests = []

    // Test user_profiles access
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, email, full_name')
        .limit(1)

      rlsTests.push({
        table: 'user_profiles',
        status: error ? 'error' : 'ok',
        error: error?.message
      })
    } catch (err) {
      rlsTests.push({
        table: 'user_profiles',
        status: 'error',
        error: 'RLS policy blocked access'
      })
    }

    // Test locations access
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name')
        .limit(1)

      rlsTests.push({
        table: 'locations',
        status: error ? 'error' : 'ok',
        error: error?.message
      })
    } catch (err) {
      rlsTests.push({
        table: 'locations',
        status: 'error',
        error: 'RLS policy blocked access'
      })
    }

    const hasErrors = rlsTests.some(test => test.status === 'error')

    return NextResponse.json({
      status: hasErrors ? 'error' : 'success',
      message: hasErrors ? 'RLS policy issues detected' : 'RLS policies are working properly',
      details: {
        policies: rlsTests
      }
    })

  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'RLS check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
