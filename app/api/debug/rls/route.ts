import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()
    
    // Test RLS policies
    const tests = []
    
    // Test 1: Public read access to user_profiles
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, email, role')
        .limit(1)
      
      tests.push({
        test: 'Public read access to user_profiles',
        success: !error,
        error: error?.message,
        data: data?.length || 0
      })
    } catch (err) {
      tests.push({
        test: 'Public read access to user_profiles',
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    // Test 2: Check if RLS is enabled
    try {
      const { data: rlsStatus, error: rlsError } = await supabase
        .rpc('check_rls_status', { table_name: 'user_profiles' })
      
      tests.push({
        test: 'RLS status check',
        success: !rlsError,
        error: rlsError?.message,
        data: rlsStatus
      })
    } catch (err) {
      tests.push({
        test: 'RLS status check',
        success: false,
        error: 'RLS check function not available'
      })
    }

    return NextResponse.json({
      success: true,
      tests
    })

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'RLS test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
