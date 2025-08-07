import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [DEBUG] Starting database debug test...')
    
    const results: any = {
      success: false,
      message: '',
      tests: {},
      errors: []
    }
    
    // Test 1: Basic connection
    console.log('🔍 [DEBUG] Test 1: Database connection...')
    const connectionTest = await testDatabaseConnection()
    results.tests.connection = connectionTest
    
    if (!connectionTest.success) {
      results.errors.push('Database connection failed')
      results.message = 'Database connection unavailable'
      return NextResponse.json(results)
    }
    
    const supabase = createServiceRoleClient()
    
    // Test 2: Check treatments table structure
    console.log('🔍 [DEBUG] Test 2: Checking treatments table structure...')
    try {
      const { data: tableInfo, error: tableError } = await supabase
        .rpc('get_table_columns', { table_name: 'treatments' })
        .single()
      
      if (tableError) {
        // Fallback: try to query the table directly to see what columns exist
        const { data: sampleData, error: sampleError } = await supabase
          .from('treatments')
          .select('*')
          .limit(1)
        
        if (sampleError) {
          results.tests.tableStructure = {
            success: false,
            error: sampleError.message,
            details: 'Could not access treatments table'
          }
        } else {
          results.tests.tableStructure = {
            success: true,
            columns: sampleData && sampleData.length > 0 ? Object.keys(sampleData[0]) : [],
            sampleData: sampleData
          }
        }
      } else {
        results.tests.tableStructure = {
          success: true,
          tableInfo: tableInfo
        }
      }
    } catch (error) {
      results.tests.tableStructure = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error checking table structure'
      }
    }
    
    // Test 3: Check treatment_categories table
    console.log('🔍 [DEBUG] Test 3: Checking treatment_categories table...')
    try {
      const { data: categories, error: categoriesError } = await supabase
        .from('treatment_categories')
        .select('*')
        .limit(5)
      
      results.tests.categories = {
        success: !categoriesError,
        error: categoriesError?.message,
        count: categories?.length || 0,
        sampleData: categories
      }
    } catch (error) {
      results.tests.categories = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error checking categories'
      }
    }
    
    // Test 4: Try to create a test treatment
    console.log('🔍 [DEBUG] Test 4: Testing treatment creation...')
    try {
      const testTreatment = {
        name: `Debug Test Treatment ${Date.now()}`,
        description: 'This is a test treatment for debugging',
        base_price: 99.99,
        duration: 60,
        is_active: true,
        requires_consent: false,
        consent_text: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      
      const { data: createdTreatment, error: createError } = await supabase
        .from('treatments')
        .insert(testTreatment)
        .select('*')
        .single()
      
      if (createError) {
        results.tests.create = {
          success: false,
          error: createError.message,
          details: createError
        }
        results.errors.push(`CREATE failed: ${createError.message}`)
      } else {
        results.tests.create = {
          success: true,
          treatmentId: createdTreatment.id,
          treatment: createdTreatment
        }
        
        // Test 5: Try to update the test treatment
        console.log('🔍 [DEBUG] Test 5: Testing treatment update...')
        const { data: updatedTreatment, error: updateError } = await supabase
          .from('treatments')
          .update({
            name: `Updated Debug Test Treatment ${Date.now()}`,
            updated_at: new Date().toISOString()
          })
          .eq('id', createdTreatment.id)
          .select('*')
          .single()
        
        results.tests.update = {
          success: !updateError,
          error: updateError?.message,
          treatment: updatedTreatment
        }
        
        // Test 6: Clean up - delete the test treatment
        console.log('🔍 [DEBUG] Test 6: Cleaning up test data...')
        const { error: deleteError } = await supabase
          .from('treatments')
          .delete()
          .eq('id', createdTreatment.id)
        
        results.tests.cleanup = {
          success: !deleteError,
          error: deleteError?.message
        }
      }
    } catch (error) {
      results.tests.create = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error creating treatment'
      }
      results.errors.push(`CREATE exception: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
    
    // Test 7: Environment check
    results.tests.environment = {
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Present' : 'Missing',
      supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Present' : 'Missing',
      supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Present' : 'Missing',
      nodeEnv: process.env.NODE_ENV
    }
    
    // Determine overall success
    const hasErrors = results.errors.length > 0
    const criticalTestsFailed = !results.tests.connection?.success || !results.tests.create?.success
    
    results.success = !hasErrors && !criticalTestsFailed
    results.message = results.success 
      ? 'All database tests passed successfully' 
      : `Database tests failed: ${results.errors.join(', ')}`
    
    console.log('✅ [DEBUG] Database debug test completed')
    console.log('📊 [DEBUG] Results:', results)
    
    return NextResponse.json(results)
    
  } catch (error) {
    console.error('❌ [DEBUG] Error in debug test:', error)
    return NextResponse.json({
      success: false,
      message: 'Debug test failed with exception',
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}
