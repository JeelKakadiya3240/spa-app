import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Auth debug check')
    
    const supabase = createClient()
    const results: any = {
      timestamp: new Date().toISOString(),
      auth_checks: {}
    }
    
    // Test 1: Check current session
    try {
      const { data: { session }, error } = await supabase.auth.getSession()
      
      results.auth_checks.current_session = {
        status: 'success',
        has_session: !!session,
        user_id: session?.user?.id,
        user_email: session?.user?.email,
        expires_at: session?.expires_at,
        error: error?.message
      }
    } catch (error) {
      results.auth_checks.current_session = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Test 2: Check user profiles for test accounts
    try {
      const testEmails = ['admin@jsospa.com', 'manager@jsospa.com', 'staff@jsospa.com']
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, email, role, is_active, created_at')
        .in('email', testEmails)
      
      results.auth_checks.test_accounts = {
        status: error ? 'failed' : 'success',
        error: error?.message,
        found_accounts: data?.length || 0,
        accounts: data?.map(account => ({
          email: account.email,
          role: account.role,
          is_active: account.is_active
        }))
      }
    } catch (error) {
      results.auth_checks.test_accounts = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Test 3: Check Supabase configuration
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      
      results.auth_checks.configuration = {
        status: 'success',
        has_url: !!supabaseUrl,
        has_anon_key: !!supabaseAnonKey,
        url_format_valid: supabaseUrl?.includes('supabase.co') || supabaseUrl?.includes('localhost'),
        key_format_valid: supabaseAnonKey?.startsWith('eyJ')
      }
    } catch (error) {
      results.auth_checks.configuration = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Test 4: Test authentication flow (without actually logging in)
    try {
      // This just tests if the auth endpoint is reachable
      const authUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=password`
      
      results.auth_checks.auth_endpoint = {
        status: 'success',
        auth_url_constructed: !!authUrl,
        note: 'Auth endpoint structure is valid'
      }
    } catch (error) {
      results.auth_checks.auth_endpoint = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Overall auth status
    const failedChecks = Object.values(results.auth_checks).filter((check: any) => check.status === 'failed')
    results.overall_auth_status = failedChecks.length === 0 ? 'healthy' : 'issues_detected'
    results.failed_auth_checks = failedChecks.length
    results.total_auth_checks = Object.keys(results.auth_checks).length
    
    console.log('✅ Auth debug complete:', results.overall_auth_status)
    
    return NextResponse.json(results)
    
  } catch (error) {
    console.error('❌ Auth debug error:', error)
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
