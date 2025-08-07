import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient, testDatabaseConnection } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [DEBUG] Testing treatments database operations...')
    
    // Test database connection
    const connectionTest = await testDatabaseConnection()
    console.log('🔍 [DEBUG] Connection test result:', connectionTest)
    
    if (!connectionTest.success) {
      return NextResponse.json({
        success: false,
        error: 'Database connection failed',
        details: connectionTest
      })
    }
    
    const supabase = createServiceRoleClient()
    
    // Test basic select
    console.log('🔍 [DEBUG] Testing basic select...')
    const { data: selectData, error: selectError } = await supabase
      .from('treatments')
      .select('*')
      .limit(5)
    
    if (selectError) {
      console.error('❌ [DEBUG] Select error:', selectError)
      return NextResponse.json({
        success: false,
        error: 'Select failed',
        details: selectError
      })
    }
    
    console.log('✅ [DEBUG] Select successful, found', selectData?.length, 'treatments')
    
    // Test insert
    console.log('🔍 [DEBUG] Testing insert...')
    const testTreatment = {
      name: `Debug Test Treatment ${Date.now()}`,
      description: 'This is a test treatment for debugging',
      base_price: 99.99,
      duration: 60,
      is_active: true,
      requires_consent: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    
    const { data: insertData, error: insertError } = await supabase
      .from('treatments')
      .insert(testTreatment)
      .select('*')
      .single()
    
    if (insertError) {
      console.error('❌ [DEBUG] Insert error:', insertError)
      return NextResponse.json({
        success: false,
        error: 'Insert failed',
        details: insertError,
        selectData: selectData
      })
    }
    
    console.log('✅ [DEBUG] Insert successful:', insertData)
    
    // Test update
    console.log('🔍 [DEBUG] Testing update...')
    const { data: updateData, error: updateError } = await supabase
      .from('treatments')
      .update({
        name: `Updated Debug Test Treatment ${Date.now()}`,
        updated_at: new Date().toISOString()
      })
      .eq('id', insertData.id)
      .select('*')
      .single()
    
    if (updateError) {
      console.error('❌ [DEBUG] Update error:', updateError)
      return NextResponse.json({
        success: false,
        error: 'Update failed',
        details: updateError,
        insertData: insertData
      })
    }
    
    console.log('✅ [DEBUG] Update successful:', updateData)
    
    // Clean up - delete the test record
    console.log('🔍 [DEBUG] Cleaning up test record...')
    const { error: deleteError } = await supabase
      .from('treatments')
      .delete()
      .eq('id', insertData.id)
    
    if (deleteError) {
      console.warn('⚠️ [DEBUG] Cleanup failed:', deleteError)
    } else {
      console.log('✅ [DEBUG] Cleanup successful')
    }
    
    return NextResponse.json({
      success: true,
      message: 'All database operations successful',
      details: {
        connection: connectionTest,
        selectCount: selectData?.length,
        insertedId: insertData.id,
        updatedName: updateData.name
      }
    })
    
  } catch (error) {
    console.error('❌ [DEBUG] Error in debug route:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      details: error
    }, { status: 500 })
  }
}
