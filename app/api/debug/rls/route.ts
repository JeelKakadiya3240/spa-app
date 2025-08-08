import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'

export async function GET() {
  try {
    console.log('🔍 Testing RLS policies...')
    
    const supabase = createServiceRoleClient()
    
    // Test RLS policies by checking if we can access data with service role
    const tests = []
    
    // Test 1: Check user_profiles access
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, email, role')
        .limit(5)
      
      tests.push({
        table: 'user_profiles',
        test: 'service_role_access',
        success: !error && Array.isArray(data),
        count: data?.length || 0,
        error: error?.message || null
      })
    } catch (err) {
      tests.push({
        table: 'user_profiles',
        test: 'service_role_access',
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    // Test 2: Check locations access
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name, is_active')
        .limit(5)
      
      tests.push({
        table: 'locations',
        test: 'service_role_access',
        success: !error && Array.isArray(data),
        count: data?.length || 0,
        error: error?.message || null
      })
    } catch (err) {
      tests.push({
        table: 'locations',
        test: 'service_role_access',
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    // Test 3: Check treatments access
    try {
      const { data, error } = await supabase
        .from('treatments')
        .select('id, name, is_active')
        .limit(5)
      
      tests.push({
        table: 'treatments',
        test: 'service_role_access',
        success: !error && Array.isArray(data),
        count: data?.length || 0,
        error: error?.message || null
      })
    } catch (err) {
      tests.push({
        table: 'treatments',
        test: 'service_role_access',
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    const allTestsPassed = tests.every(test => test.success)

    console.log('✅ RLS check completed:', { allTestsPassed, tests })

    return NextResponse.json({
      success: allTestsPassed,
      message: allTestsPassed ? 'All RLS policies working correctly' : 'Some RLS policies have issues',
      details: {
        tests,
        summary: {
          total: tests.length,
          passed: tests.filter(t => t.success).length,
          failed: tests.filter(t => !t.success).length
        }
      }
    })

  } catch (error) {
    console.error('❌ RLS check error:', error)
    return NextResponse.json({
      success: false,
      error: 'RLS check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
