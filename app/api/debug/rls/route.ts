import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 RLS debug check')
    
    const supabase = createClient()
    const results: any = {
      timestamp: new Date().toISOString(),
      rls_checks: {}
    }
    
    // Test 1: Check RLS policies on user_profiles
    try {
      const { data, error } = await supabase
        .rpc('check_rls_policies', { table_name: 'user_profiles' })
      
      results.rls_checks.user_profiles_policies = {
        status: error ? 'failed' : 'success',
        error: error?.message,
        policies: data
      }
    } catch (error) {
      // If RPC doesn't exist, try direct query
      try {
        const { data, error: queryError } = await supabase
          .from('user_profiles')
          .select('id, email, role')
          .limit(1)
        
        results.rls_checks.user_profiles_access = {
          status: queryError ? 'failed' : 'success',
          error: queryError?.message,
          can_access: !!data && data.length > 0
        }
      } catch (directError) {
        results.rls_checks.user_profiles_access = {
          status: 'failed',
          error: directError instanceof Error ? directError.message : 'Unknown error'
        }
      }
    }
    
    // Test 2: Anonymous access test
    try {
      const anonSupabase = createClient()
      const { data, error } = await anonSupabase
        .from('user_profiles')
        .select('id')
        .limit(1)
      
      results.rls_checks.anonymous_access = {
        status: 'success',
        can_access_without_auth: !!data && data.length > 0,
        error: error?.message,
        note: 'This should typically be false for security'
      }
    } catch (error) {
      results.rls_checks.anonymous_access = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Test 3: Check if RLS is enabled
    try {
      const { data, error } = await supabase
        .from('pg_tables')
        .select('tablename, rowsecurity')
        .eq('schemaname', 'public')
        .in('tablename', ['user_profiles', 'locations', 'treatments'])
      
      results.rls_checks.rls_enabled = {
        status: error ? 'failed' : 'success',
        error: error?.message,
        tables: data
      }
    } catch (error) {
      results.rls_checks.rls_enabled = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Overall RLS status
    const failedChecks = Object.values(results.rls_checks).filter((check: any) => check.status === 'failed')
    results.overall_rls_status = failedChecks.length === 0 ? 'healthy' : 'issues_detected'
    results.failed_rls_checks = failedChecks.length
    results.total_rls_checks = Object.keys(results.rls_checks).length
    
    console.log('✅ RLS debug complete:', results.overall_rls_status)
    
    return NextResponse.json(results)
    
  } catch (error) {
    console.error('❌ RLS debug error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
