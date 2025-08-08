import { NextResponse } from 'next/server'
import { createClient, createServiceRoleClient } from '@/lib/supabase'

export async function GET() {
  try {
    console.log('🔍 [DEBUG] Checking RLS policies...')
    
    const anonClient = createClient()
    const serviceClient = createServiceRoleClient()
    
    const results = {
      success: true,
      policies_active: false,
      tests: {
        anonClient: {
          success: false,
          recordCount: 0,
          data: [] as any[],
          error: null as string | null
        },
        serviceRoleClient: {
          success: false,
          recordCount: 0,
          data: [] as any[],
          error: null as string | null
        }
      },
      policies: [] as any[],
      diagnosis: {
        issue: 'UNKNOWN',
        recommendation: 'Unable to determine RLS status'
      }
    }
    
    // Test anonymous client access
    try {
      const { data: anonData, error: anonError } = await anonClient
        .from('user_profiles')
        .select('id, email, role, is_active')
        .limit(5)
      
      if (anonError) {
        results.tests.anonClient.error = anonError.message
      } else {
        results.tests.anonClient.success = true
        results.tests.anonClient.recordCount = anonData?.length || 0
        results.tests.anonClient.data = anonData || []
      }
    } catch (error) {
      results.tests.anonClient.error = error instanceof Error ? error.message : 'Unknown error'
    }
    
    // Test service role client access
    try {
      const { data: serviceData, error: serviceError } = await serviceClient
        .from('user_profiles')
        .select('id, email, role, is_active')
        .limit(5)
      
      if (serviceError) {
        results.tests.serviceRoleClient.error = serviceError.message
      } else {
        results.tests.serviceRoleClient.success = true
        results.tests.serviceRoleClient.recordCount = serviceData?.length || 0
        results.tests.serviceRoleClient.data = serviceData || []
      }
    } catch (error) {
      results.tests.serviceRoleClient.error = error instanceof Error ? error.message : 'Unknown error'
    }
    
    // Get RLS policies
    try {
      const { data: policies, error: policyError } = await serviceClient
        .from('pg_policies')
        .select('*')
        .eq('tablename', 'user_profiles')
      
      if (!policyError && policies) {
        results.policies = policies
      }
    } catch (error) {
      console.warn('Could not fetch RLS policies:', error)
    }
    
    // Determine RLS status and diagnosis
    if (results.tests.serviceRoleClient.success && results.tests.serviceRoleClient.recordCount > 0) {
      results.policies_active = true
      
      if (results.tests.anonClient.success && results.tests.anonClient.recordCount > 0) {
        results.diagnosis = {
          issue: 'DATA_ACCESSIBLE',
          recommendation: 'RLS policies are configured to allow anonymous access to user profiles. This is expected for authentication.'
        }
      } else {
        results.diagnosis = {
          issue: 'RLS_BLOCKING_ANON',
          recommendation: 'RLS policies are properly blocking anonymous access. Service role can access data.'
        }
      }
    } else {
      results.policies_active = false
      results.diagnosis = {
        issue: 'NO_DATA_ACCESS',
        recommendation: 'Neither anonymous nor service role can access data. Check database connection and table existence.'
      }
    }
    
    console.log('✅ [DEBUG] RLS check completed:', {
      policies_active: results.policies_active,
      anonRecords: results.tests.anonClient.recordCount,
      serviceRecords: results.tests.serviceRoleClient.recordCount
    })
    
    return NextResponse.json(results)
    
  } catch (error) {
    console.error('❌ [DEBUG] RLS check error:', error)
    return NextResponse.json({
      success: false,
      policies_active: false,
      error: error instanceof Error ? error.message : 'Unknown RLS check error',
      details: error
    }, { status: 500 })
  }
}
