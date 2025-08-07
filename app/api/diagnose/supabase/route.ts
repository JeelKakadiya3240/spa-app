import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient, validateEnvironment } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [DIAGNOSE] Starting Supabase diagnostic...')
    
    const diagnostics = {
      timestamp: new Date().toISOString(),
      environment: {},
      connection: {},
      tables: {},
      permissions: {},
      recommendations: []
    }
    
    // 1. Environment Check
    console.log('🔍 [DIAGNOSE] Checking environment variables...')
    const envCheck = validateEnvironment()
    diagnostics.environment = {
      isValid: envCheck.isValid,
      present: envCheck.present,
      missing: envCheck.missing,
      urls: {
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? 
          process.env.NEXT_PUBLIC_SUPABASE_URL.substring(0, 30) + '...' : 'Missing',
        hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        hasServiceRole: !!process.env.SUPABASE_SERVICE_ROLE_KEY
      }
    }
    
    if (!envCheck.isValid) {
      diagnostics.recommendations.push('Set missing environment variables in .env.local')
      return NextResponse.json(diagnostics)
    }
    
    // 2. Basic Connection Test
    console.log('🔍 [DIAGNOSE] Testing basic connection...')
    try {
      const supabase = createServiceRoleClient()
      
      // Try to make a simple request to test connectivity
      const { data, error } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .limit(1)
      
      if (error) {
        diagnostics.connection = {
          success: false,
          error: error.message,
          code: error.code,
          hint: error.hint,
          details: error.details
        }
        
        // Analyze the error
        if (error.message.includes('Invalid')) {
          diagnostics.recommendations.push('Check your Supabase URL and API keys - they may be incorrect')
        }
        if (error.message.includes('permission')) {
          diagnostics.recommendations.push('Check your RLS policies and table permissions')
        }
        if (error.message.includes('network') || error.message.includes('fetch')) {
          diagnostics.recommendations.push('Check your internet connection and Supabase project status')
        }
      } else {
        diagnostics.connection = {
          success: true,
          message: 'Basic connection successful',
          tablesFound: data?.length || 0
        }
      }
    } catch (connectionError) {
      diagnostics.connection = {
        success: false,
        error: connectionError instanceof Error ? connectionError.message : 'Unknown connection error',
        type: connectionError instanceof Error ? connectionError.constructor.name : 'UnknownError'
      }
      
      if (connectionError instanceof SyntaxError) {
        diagnostics.recommendations.push('Supabase is returning invalid JSON - check your project URL and status')
      }
    }
    
    // 3. Table Structure Check (only if connection works)
    if (diagnostics.connection.success) {
      console.log('🔍 [DIAGNOSE] Checking table structure...')
      try {
        const supabase = createServiceRoleClient()
        
        const requiredTables = ['treatments', 'treatment_categories', 'treatment_addons', 'locations']
        const tableChecks = await Promise.allSettled(
          requiredTables.map(tableName => 
            supabase.from(tableName).select('count', { count: 'exact' }).limit(0)
          )
        )
        
        diagnostics.tables = requiredTables.reduce((acc, tableName, index) => {
          const result = tableChecks[index]
          acc[tableName] = {
            exists: result.status === 'fulfilled',
            error: result.status === 'rejected' ? result.reason?.message : null,
            count: result.status === 'fulfilled' ? result.value.count : 0
          }
          return acc
        }, {} as any)
        
        const missingTables = Object.entries(diagnostics.tables)
          .filter(([_, info]: [string, any]) => !info.exists)
          .map(([name]) => name)
        
        if (missingTables.length > 0) {
          diagnostics.recommendations.push(`Create missing tables: ${missingTables.join(', ')}`)
        }
      } catch (tableError) {
        diagnostics.tables = {
          error: tableError instanceof Error ? tableError.message : 'Unknown table error'
        }
      }
    }
    
    // 4. Permission Check (only if tables exist)
    if (diagnostics.connection.success && Object.keys(diagnostics.tables).length > 0) {
      console.log('🔍 [DIAGNOSE] Checking permissions...')
      try {
        const supabase = createServiceRoleClient()
        
        // Test basic CRUD operations on treatments table
        const permissionTests = {
          read: false,
          insert: false,
          update: false,
          delete: false
        }
        
        // Test read
        try {
          await supabase.from('treatments').select('id').limit(1)
          permissionTests.read = true
        } catch (e) {
          // Read failed
        }
        
        // Test insert (with rollback)
        try {
          const { data, error } = await supabase
            .from('treatments')
            .insert({
              name: 'TEST_PERMISSION_CHECK',
              base_price: 0,
              duration: 1,
              is_active: false
            })
            .select('id')
            .single()
          
          if (!error && data) {
            permissionTests.insert = true
            
            // Test update
            try {
              await supabase
                .from('treatments')
                .update({ name: 'TEST_PERMISSION_CHECK_UPDATED' })
                .eq('id', data.id)
              permissionTests.update = true
            } catch (e) {
              // Update failed
            }
            
            // Test delete (cleanup)
            try {
              await supabase
                .from('treatments')
                .delete()
                .eq('id', data.id)
              permissionTests.delete = true
            } catch (e) {
              // Delete failed
            }
          }
        } catch (e) {
          // Insert failed
        }
        
        diagnostics.permissions = permissionTests
        
        const failedPermissions = Object.entries(permissionTests)
          .filter(([_, allowed]) => !allowed)
          .map(([operation]) => operation)
        
        if (failedPermissions.length > 0) {
          diagnostics.recommendations.push(`Check RLS policies for operations: ${failedPermissions.join(', ')}`)
        }
      } catch (permError) {
        diagnostics.permissions = {
          error: permError instanceof Error ? permError.message : 'Unknown permission error'
        }
      }
    }
    
    // Final recommendations
    if (diagnostics.recommendations.length === 0) {
      diagnostics.recommendations.push('All Supabase diagnostics passed successfully!')
    }
    
    console.log('✅ [DIAGNOSE] Supabase diagnostic completed')
    
    return NextResponse.json(diagnostics)
    
  } catch (error) {
    console.error('❌ [DIAGNOSE] Error in Supabase diagnostic:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}
