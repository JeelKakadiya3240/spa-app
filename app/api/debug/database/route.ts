import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Database debug check')
    
    const supabase = createClient()
    const results: any = {
      timestamp: new Date().toISOString(),
      checks: {}
    }
    
    // Test 1: Basic connection
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('count(*)')
        .limit(1)
      
      results.checks.connection = {
        status: error ? 'failed' : 'success',
        error: error?.message,
        result: data
      }
    } catch (error) {
      results.checks.connection = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Test 2: User profiles table
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, email, role, is_active')
        .limit(5)
      
      results.checks.user_profiles = {
        status: error ? 'failed' : 'success',
        error: error?.message,
        count: data?.length || 0,
        sample: data?.slice(0, 3)
      }
    } catch (error) {
      results.checks.user_profiles = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Test 3: Locations table
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name, is_active')
        .limit(5)
      
      results.checks.locations = {
        status: error ? 'failed' : 'success',
        error: error?.message,
        count: data?.length || 0,
        sample: data?.slice(0, 3)
      }
    } catch (error) {
      results.checks.locations = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Test 4: Treatments table
    try {
      const { data, error } = await supabase
        .from('treatments')
        .select('id, name, category_id')
        .limit(5)
      
      results.checks.treatments = {
        status: error ? 'failed' : 'success',
        error: error?.message,
        count: data?.length || 0,
        sample: data?.slice(0, 3)
      }
    } catch (error) {
      results.checks.treatments = {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
    
    // Overall status
    const failedChecks = Object.values(results.checks).filter((check: any) => check.status === 'failed')
    results.overall_status = failedChecks.length === 0 ? 'healthy' : 'issues_detected'
    results.failed_checks = failedChecks.length
    results.total_checks = Object.keys(results.checks).length
    
    console.log('✅ Database debug complete:', results.overall_status)
    
    return NextResponse.json(results)
    
  } catch (error) {
    console.error('❌ Database debug error:', error)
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
