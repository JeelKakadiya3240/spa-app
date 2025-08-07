import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient, testDatabaseConnection, validateEnvironment } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [DEBUG] Debug treatments endpoint called')
    
    const tests = []
    const startTime = Date.now()
    
    // Test 1: Environment Variables
    console.log('🔍 [DEBUG] Testing environment variables...')
    const envValidation = validateEnvironment()
    tests.push({
      name: 'Environment Variables',
      success: envValidation.isValid,
      message: envValidation.isValid 
        ? 'All required environment variables are present'
        : `Missing variables: ${envValidation.missing.join(', ')}`,
      details: {
        present: envValidation.present,
        missing: envValidation.missing,
        isValid: envValidation.isValid
      },
      duration: Date.now() - startTime
    })
    
    // Test 2: Database Connection
    console.log('🔍 [DEBUG] Testing database connection...')
    const dbTestStart = Date.now()
    const connectionTest = await testDatabaseConnection()
    tests.push({
      name: 'Database Connection',
      success: connectionTest.success,
      message: connectionTest.success 
        ? 'Database connection successful'
        : connectionTest.error || 'Database connection failed',
      details: connectionTest.details,
      error: connectionTest.error,
      duration: Date.now() - dbTestStart
    })
    
    // Test 3: Table Structure
    console.log('🔍 [DEBUG] Testing table structure...')
    const tableTestStart = Date.now()
    let tableTest = {
      name: 'Table Structure',
      success: false,
      message: 'Could not check table structure',
      details: {},
      duration: 0
    }
    
    if (connectionTest.success) {
      try {
        const supabase = createServiceRoleClient()
        
        // Check if main tables exist
        const tableChecks = await Promise.allSettled([
          supabase.from('treatments').select('count', { count: 'exact' }).limit(0),
          supabase.from('treatment_categories').select('count', { count: 'exact' }).limit(0),
          supabase.from('treatment_addons').select('count', { count: 'exact' }).limit(0),
          supabase.from('locations').select('count', { count: 'exact' }).limit(0)
        ])
        
        const tableResults = {
          treatments: tableChecks[0].status === 'fulfilled' ? 'exists' : 'missing',
          treatment_categories: tableChecks[1].status === 'fulfilled' ? 'exists' : 'missing',
          treatment_addons: tableChecks[2].status === 'fulfilled' ? 'exists' : 'missing',
          locations: tableChecks[3].status === 'fulfilled' ? 'exists' : 'missing'
        }
        
        const existingTables = Object.values(tableResults).filter(status => status === 'exists').length
        const totalTables = Object.keys(tableResults).length
        
        tableTest = {
          name: 'Table Structure',
          success: existingTables === totalTables,
          message: `${existingTables}/${totalTables} required tables found`,
          details: tableResults,
          duration: Date.now() - tableTestStart
        }
      } catch (error) {
        tableTest = {
          name: 'Table Structure',
          success: false,
          message: 'Error checking table structure',
          details: { error: error instanceof Error ? error.message : 'Unknown error' },
          duration: Date.now() - tableTestStart
        }
      }
    }
    tests.push(tableTest)
    
    // Test 4: Data Loading
    console.log('🔍 [DEBUG] Testing data loading...')
    const dataTestStart = Date.now()
    let dataTest = {
      name: 'Data Loading',
      success: false,
      message: 'Could not load data',
      details: {},
      duration: 0
    }
    
    if (connectionTest.success) {
      try {
        const supabase = createServiceRoleClient()
        
        // Try to load sample data from each table
        const dataChecks = await Promise.allSettled([
          supabase.from('treatments').select('id, name').limit(5),
          supabase.from('treatment_categories').select('id, name').limit(5),
          supabase.from('treatment_addons').select('id, name').limit(5),
          supabase.from('locations').select('id, name').limit(5)
        ])
        
        const dataResults = {
          treatments: {
            status: dataChecks[0].status,
            count: dataChecks[0].status === 'fulfilled' ? dataChecks[0].value.data?.length || 0 : 0,
            error: dataChecks[0].status === 'rejected' ? dataChecks[0].reason?.message : null
          },
          treatment_categories: {
            status: dataChecks[1].status,
            count: dataChecks[1].status === 'fulfilled' ? dataChecks[1].value.data?.length || 0 : 0,
            error: dataChecks[1].status === 'rejected' ? dataChecks[1].reason?.message : null
          },
          treatment_addons: {
            status: dataChecks[2].status,
            count: dataChecks[2].status === 'fulfilled' ? dataChecks[2].value.data?.length || 0 : 0,
            error: dataChecks[2].status === 'rejected' ? dataChecks[2].reason?.message : null
          },
          locations: {
            status: dataChecks[3].status,
            count: dataChecks[3].status === 'fulfilled' ? dataChecks[3].value.data?.length || 0 : 0,
            error: dataChecks[3].status === 'rejected' ? dataChecks[3].reason?.message : null
          }
        }
        
        const totalRecords = Object.values(dataResults).reduce((sum, result) => sum + result.count, 0)
        const successfulQueries = Object.values(dataResults).filter(result => result.status === 'fulfilled').length
        
        dataTest = {
          name: 'Data Loading',
          success: successfulQueries > 0,
          message: `Loaded ${totalRecords} records from ${successfulQueries}/4 tables`,
          details: dataResults,
          duration: Date.now() - dataTestStart
        }
      } catch (error) {
        dataTest = {
          name: 'Data Loading',
          success: false,
          message: 'Error loading data',
          details: { error: error instanceof Error ? error.message : 'Unknown error' },
          duration: Date.now() - dataTestStart
        }
      }
    }
    tests.push(dataTest)
    
    // Test 5: API Endpoints
    console.log('🔍 [DEBUG] Testing API endpoints...')
    const apiTestStart = Date.now()
    try {
      // Test internal API calls
      const apiResults = await Promise.allSettled([
        fetch(`${request.nextUrl.origin}/api/locations`),
        fetch(`${request.nextUrl.origin}/api/treatments`),
        fetch(`${request.nextUrl.origin}/api/treatment-addons`)
      ])
      
      const apiTest = {
        name: 'API Endpoints',
        success: apiResults.every(result => result.status === 'fulfilled'),
        message: `${apiResults.filter(r => r.status === 'fulfilled').length}/3 API endpoints responding`,
        details: {
          locations: apiResults[0].status === 'fulfilled' ? 'OK' : 'Failed',
          treatments: apiResults[1].status === 'fulfilled' ? 'OK' : 'Failed',
          treatment_addons: apiResults[2].status === 'fulfilled' ? 'OK' : 'Failed'
        },
        duration: Date.now() - apiTestStart
      }
      tests.push(apiTest)
    } catch (error) {
      tests.push({
        name: 'API Endpoints',
        success: false,
        message: 'Error testing API endpoints',
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
        duration: Date.now() - apiTestStart
      })
    }
    
    // Summary
    const successfulTests = tests.filter(test => test.success).length
    const totalTests = tests.length
    const overallSuccess = successfulTests === totalTests
    const totalDuration = Date.now() - startTime
    
    console.log(`✅ [DEBUG] Debug complete: ${successfulTests}/${totalTests} tests passed in ${totalDuration}ms`)
    
    return NextResponse.json({
      success: overallSuccess,
      summary: {
        passed: successfulTests,
        total: totalTests,
        duration: totalDuration,
        timestamp: new Date().toISOString()
      },
      tests,
      recommendations: generateRecommendations(tests)
    })
    
  } catch (error) {
    console.error('❌ [DEBUG] Error in debug endpoint:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      tests: [],
      summary: {
        passed: 0,
        total: 0,
        duration: 0,
        timestamp: new Date().toISOString()
      }
    }, { status: 500 })
  }
}

function generateRecommendations(tests: any[]): string[] {
  const recommendations: string[] = []
  
  const envTest = tests.find(t => t.name === 'Environment Variables')
  if (!envTest?.success) {
    recommendations.push('Configure missing environment variables in your .env.local file')
  }
  
  const dbTest = tests.find(t => t.name === 'Database Connection')
  if (!dbTest?.success) {
    recommendations.push('Check your Supabase URL and API keys')
    recommendations.push('Ensure your Supabase project is active and accessible')
  }
  
  const tableTest = tests.find(t => t.name === 'Table Structure')
  if (!tableTest?.success) {
    recommendations.push('Run the database setup script to create required tables')
    recommendations.push('Check your database permissions and schema')
  }
  
  const dataTest = tests.find(t => t.name === 'Data Loading')
  if (!dataTest?.success) {
    recommendations.push('Run the sample data population script')
    recommendations.push('Check table permissions and data integrity')
  }
  
  const apiTest = tests.find(t => t.name === 'API Endpoints')
  if (!apiTest?.success) {
    recommendations.push('Check API route configurations and middleware')
    recommendations.push('Verify Next.js server is running correctly')
  }
  
  if (recommendations.length === 0) {
    recommendations.push('All systems are working correctly!')
  }
  
  return recommendations
}
