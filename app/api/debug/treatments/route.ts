import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'
import { 
  getTreatments, 
  createTreatment, 
  updateTreatment, 
  deleteTreatment,
  getTreatmentCategories 
} from '@/lib/treatments'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [DEBUG] Starting treatment CRUD test...')
    
    const results: any = {
      timestamp: new Date().toISOString(),
      tests: []
    }
    
    // Test 1: Database Connection
    try {
      const supabase = createServiceRoleClient()
      const { data, error } = await supabase
        .from('treatments')
        .select('count(*)')
        .limit(1)
      
      results.tests.push({
        name: 'Database Connection',
        success: !error,
        message: error ? error.message : 'Connection successful',
        data: data
      })
    } catch (error) {
      results.tests.push({
        name: 'Database Connection',
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        error: error
      })
    }
    
    // Test 2: Read Treatments
    try {
      const treatmentsResult = await getTreatments()
      results.tests.push({
        name: 'READ Treatments',
        success: treatmentsResult.success,
        message: `Found ${treatmentsResult.treatments?.length || 0} treatments`,
        source: treatmentsResult.source,
        data: treatmentsResult.treatments?.slice(0, 2) // First 2 for brevity
      })
    } catch (error) {
      results.tests.push({
        name: 'READ Treatments',
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        error: error
      })
    }
    
    // Test 3: Read Categories
    try {
      const categoriesResult = await getTreatmentCategories()
      results.tests.push({
        name: 'READ Categories',
        success: categoriesResult.success,
        message: `Found ${categoriesResult.categories?.length || 0} categories`,
        source: categoriesResult.source,
        data: categoriesResult.categories?.slice(0, 2) // First 2 for brevity
      })
    } catch (error) {
      results.tests.push({
        name: 'READ Categories',
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        error: error
      })
    }
    
    // Test 4: Create Treatment
    try {
      const testTreatment = {
        name: `Test Treatment ${Date.now()}`,
        description: 'This is a test treatment created by the debug API',
        base_price: 99.99,
        duration: 60,
        category_id: null,
        is_active: true,
        requires_consent: false,
        consent_text: ''
      }
      
      const createResult = await createTreatment(testTreatment)
      results.tests.push({
        name: 'CREATE Treatment',
        success: createResult.success,
        message: createResult.success ? 'Treatment created successfully' : createResult.error,
        source: createResult.source,
        data: createResult.treatment
      })
      
      // Test 5: Update Treatment (if create was successful)
      if (createResult.success && createResult.treatment) {
        try {
          const updateResult = await updateTreatment(createResult.treatment.id, {
            name: `Updated ${createResult.treatment.name}`,
            base_price: 149.99
          })
          
          results.tests.push({
            name: 'UPDATE Treatment',
            success: updateResult.success,
            message: updateResult.success ? 'Treatment updated successfully' : updateResult.error,
            source: updateResult.source,
            data: updateResult.treatment
          })
          
          // Test 6: Delete Treatment (if update was successful)
          if (updateResult.success) {
            try {
              const deleteResult = await deleteTreatment(createResult.treatment.id)
              results.tests.push({
                name: 'DELETE Treatment',
                success: deleteResult.success,
                message: deleteResult.success ? 'Treatment deleted successfully' : deleteResult.error,
                source: deleteResult.source
              })
            } catch (error) {
              results.tests.push({
                name: 'DELETE Treatment',
                success: false,
                message: error instanceof Error ? error.message : 'Unknown error',
                error: error
              })
            }
          }
        } catch (error) {
          results.tests.push({
            name: 'UPDATE Treatment',
            success: false,
            message: error instanceof Error ? error.message : 'Unknown error',
            error: error
          })
        }
      }
    } catch (error) {
      results.tests.push({
        name: 'CREATE Treatment',
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        error: error
      })
    }
    
    // Calculate overall success
    const successfulTests = results.tests.filter((t: any) => t.success).length
    const totalTests = results.tests.length
    
    results.summary = {
      totalTests,
      successfulTests,
      failedTests: totalTests - successfulTests,
      overallSuccess: successfulTests === totalTests
    }
    
    console.log('✅ [DEBUG] Treatment CRUD test completed')
    return NextResponse.json(results)
    
  } catch (error) {
    console.error('❌ [DEBUG] Error in treatment CRUD test:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('🔍 [DEBUG] Manual treatment test with data:', body)
    
    if (body.action === 'create') {
      const result = await createTreatment(body.data)
      return NextResponse.json(result)
    }
    
    if (body.action === 'update' && body.id) {
      const result = await updateTreatment(body.id, body.data)
      return NextResponse.json(result)
    }
    
    if (body.action === 'delete' && body.id) {
      const result = await deleteTreatment(body.id)
      return NextResponse.json(result)
    }
    
    return NextResponse.json({
      success: false,
      error: 'Invalid action or missing required fields'
    }, { status: 400 })
    
  } catch (error) {
    console.error('❌ [DEBUG] Error in manual treatment test:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
