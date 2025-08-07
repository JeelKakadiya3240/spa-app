import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [DEBUG] Starting comprehensive database test...')
    
    const results: any = {
      timestamp: new Date().toISOString(),
      tests: {},
      summary: {
        passed: 0,
        failed: 0,
        total: 0
      }
    }
    
    // Test 1: Basic connection
    console.log('1️⃣ Testing basic connection...')
    const connectionTest = await testDatabaseConnection()
    results.tests.connection = {
      name: 'Database Connection',
      success: connectionTest.success,
      error: connectionTest.error,
      details: connectionTest.details
    }
    
    if (connectionTest.success) {
      results.summary.passed++
    } else {
      results.summary.failed++
    }
    results.summary.total++
    
    // Test 2: Table existence
    console.log('2️⃣ Testing table existence...')
    const supabase = createServiceRoleClient()
    
    try {
      const { data: tables, error: tablesError } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public')
        .in('table_name', ['treatments', 'treatment_categories'])
      
      results.tests.tables = {
        name: 'Table Existence',
        success: !tablesError && tables && tables.length >= 2,
        error: tablesError?.message,
        details: {
          found: tables?.map(t => t.table_name) || [],
          expected: ['treatments', 'treatment_categories']
        }
      }
      
      if (results.tests.tables.success) {
        results.summary.passed++
      } else {
        results.summary.failed++
      }
    } catch (error) {
      results.tests.tables = {
        name: 'Table Existence',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }
    results.summary.total++
    
    // Test 3: Column structure
    console.log('3️⃣ Testing column structure...')
    try {
      const { data: columns, error: columnsError } = await supabase
        .from('information_schema.columns')
        .select('table_name, column_name, data_type')
        .eq('table_schema', 'public')
        .eq('table_name', 'treatments')
      
      const expectedColumns = ['id', 'name', 'description', 'base_price', 'duration', 'category_id', 'is_active', 'requires_consent', 'consent_text', 'created_at', 'updated_at']
      const foundColumns = columns?.map(c => c.column_name) || []
      const missingColumns = expectedColumns.filter(col => !foundColumns.includes(col))
      
      results.tests.columns = {
        name: 'Column Structure',
        success: !columnsError && missingColumns.length === 0,
        error: columnsError?.message,
        details: {
          expected: expectedColumns,
          found: foundColumns,
          missing: missingColumns
        }
      }
      
      if (results.tests.columns.success) {
        results.summary.passed++
      } else {
        results.summary.failed++
      }
    } catch (error) {
      results.tests.columns = {
        name: 'Column Structure',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }
    results.summary.total++
    
    // Test 4: Simple data query (without joins)
    console.log('4️⃣ Testing simple data query...')
    try {
      const { data: treatments, error: treatmentsError } = await supabase
        .from('treatments')
        .select('id, name, base_price, duration, category_id, is_active')
        .limit(5)
      
      results.tests.simpleQuery = {
        name: 'Simple Data Query',
        success: !treatmentsError,
        error: treatmentsError?.message,
        details: {
          recordCount: treatments?.length || 0,
          sampleData: treatments?.slice(0, 2) || []
        }
      }
      
      if (results.tests.simpleQuery.success) {
        results.summary.passed++
      } else {
        results.summary.failed++
      }
    } catch (error) {
      results.tests.simpleQuery = {
        name: 'Simple Data Query',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }
    results.summary.total++
    
    // Test 5: Categories query
    console.log('5️⃣ Testing categories query...')
    try {
      const { data: categories, error: categoriesError } = await supabase
        .from('treatment_categories')
        .select('id, name, color, is_active')
        .limit(5)
      
      results.tests.categories = {
        name: 'Categories Query',
        success: !categoriesError,
        error: categoriesError?.message,
        details: {
          recordCount: categories?.length || 0,
          sampleData: categories?.slice(0, 2) || []
        }
      }
      
      if (results.tests.categories.success) {
        results.summary.passed++
      } else {
        results.summary.failed++
      }
    } catch (error) {
      results.tests.categories = {
        name: 'Categories Query',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }
    results.summary.total++
    
    // Test 6: Manual join query (avoiding automatic embedding)
    console.log('6️⃣ Testing manual join query...')
    try {
      const { data: joinData, error: joinError } = await supabase
        .from('treatments')
        .select(`
          id,
          name,
          base_price,
          duration,
          category_id,
          is_active,
          requires_consent,
          consent_text,
          created_at,
          updated_at
        `)
        .limit(3)
      
      // Get categories separately to avoid relationship conflicts
      let categoriesMap: Record<string, any> = {}
      if (joinData && joinData.length > 0) {
        const categoryIds = [...new Set(joinData.map(t => t.category_id).filter(Boolean))]
        if (categoryIds.length > 0) {
          const { data: cats } = await supabase
            .from('treatment_categories')
            .select('id, name, color')
            .in('id', categoryIds)
          
          categoriesMap = (cats || []).reduce((acc, cat) => {
            acc[cat.id] = cat
            return acc
          }, {} as Record<string, any>)
        }
      }
      
      // Manually join the data
      const enrichedData = joinData?.map(treatment => ({
        ...treatment,
        category: treatment.category_id ? categoriesMap[treatment.category_id] : null
      }))
      
      results.tests.manualJoin = {
        name: 'Manual Join Query',
        success: !joinError,
        error: joinError?.message,
        details: {
          recordCount: enrichedData?.length || 0,
          sampleData: enrichedData?.slice(0, 1) || [],
          categoriesFound: Object.keys(categoriesMap).length
        }
      }
      
      if (results.tests.manualJoin.success) {
        results.summary.passed++
      } else {
        results.summary.failed++
      }
    } catch (error) {
      results.tests.manualJoin = {
        name: 'Manual Join Query',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }
    results.summary.total++
    
    // Overall success
    results.success = results.summary.failed === 0
    results.message = `${results.summary.passed}/${results.summary.total} tests passed`
    
    console.log(`✅ [DEBUG] Test completed: ${results.message}`)
    
    return NextResponse.json(results)
    
  } catch (error) {
    console.error('❌ [DEBUG] Test suite error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}
