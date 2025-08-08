import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceRoleClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 DEBUG: Checking RLS status and policies...')
    
    // Test with regular client (anon key)
    const anonClient = createClient()
    
    console.log('🔍 Testing with anon client...')
    const { data: anonData, error: anonError } = await anonClient
      .from('user_profiles')
      .select('id, email, role, is_active')
      .limit(5)
    
    console.log('Anon client result:', { data: anonData, error: anonError })
    
    // Test with service role client
    let serviceRoleData = null
    let serviceRoleError = null
    
    try {
      const serviceClient = createServiceRoleClient()
      console.log('🔍 Testing with service role client...')
      
      const { data, error } = await serviceClient
        .from('user_profiles')
        .select('id, email, role, is_active')
        .limit(5)
      
      serviceRoleData = data
      serviceRoleError = error
      console.log('Service role result:', { data, error })
    } catch (serviceError) {
      console.error('Service role client error:', serviceError)
      serviceRoleError = serviceError
    }
    
    // Check RLS status using service role
    let rlsStatus = null
    let policies = null
    
    try {
      const serviceClient = createServiceRoleClient()
      
      // Check RLS status using raw SQL
      const { data: rlsData, error: rlsError } = await serviceClient
        .from('pg_class')
        .select(`
          relname,
          relrowsecurity,
          relforcerowsecurity
        `)
        .eq('relname', 'user_profiles')
        .single()
      
      if (!rlsError) {
        rlsStatus = rlsData
      }
      
      // Get policies info
      const { data: policiesData, error: policiesError } = await serviceClient
        .from('pg_policies')
        .select('policyname, permissive, roles, cmd')
        .eq('tablename', 'user_profiles')
      
      if (!policiesError) {
        policies = policiesData
      }
      
    } catch (error) {
      console.error('RLS check error:', error)
    }
    
    // Determine the issue
    let diagnosis = {
      issue: 'UNKNOWN',
      recommendation: 'Unable to determine the issue'
    }
    
    if (anonData && anonData.length > 0) {
      diagnosis = {
        issue: 'DATA_ACCESSIBLE',
        recommendation: 'Data is accessible. Authentication should work.'
      }
    } else if (serviceRoleData && serviceRoleData.length > 0) {
      diagnosis = {
        issue: 'RLS_BLOCKING_ANON',
        recommendation: 'RLS is blocking anonymous access. Need to create policy for anon role or use service role for authentication.'
      }
    } else {
      diagnosis = {
        issue: 'NO_DATA_OR_CONNECTION_ISSUE',
        recommendation: 'No data found even with service role. Check if data exists and connection is correct.'
      }
    }
    
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      tests: {
        anonClient: {
          success: !anonError,
          recordCount: anonData?.length || 0,
          data: anonData,
          error: anonError?.message
        },
        serviceRoleClient: {
          success: !serviceRoleError,
          recordCount: serviceRoleData?.length || 0,
          data: serviceRoleData,
          error: serviceRoleError?.message || (serviceRoleError ? String(serviceRoleError) : null)
        }
      },
      rlsStatus,
      policies,
      diagnosis
    })
    
  } catch (error) {
    console.error('❌ DEBUG: RLS check failed:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      details: error
    })
  }
}
