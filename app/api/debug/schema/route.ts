import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [SCHEMA] Checking database schema...')
    
    const supabase = createServiceRoleClient()
    
    // Get table information
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .in('table_name', ['treatments', 'treatment_categories', 'locations', 'client_profiles'])
    
    if (tablesError) {
      return NextResponse.json({
        success: false,
        error: 'Could not fetch table information',
        details: tablesError
      }, { status: 500 })
    }
    
    // Get column information for each table
    const schemaInfo: any = {}
    
    for (const table of tables || []) {
      const { data: columns, error: columnsError } = await supabase
        .from('information_schema.columns')
        .select('column_name, data_type, is_nullable, column_default')
        .eq('table_schema', 'public')
        .eq('table_name', table.table_name)
        .order('ordinal_position')
      
      schemaInfo[table.table_name] = {
        exists: true,
        columns: columns || [],
        error: columnsError?.message
      }
    }
    
    // Check for missing tables
    const expectedTables = ['treatments', 'treatment_categories', 'locations', 'client_profiles']
    const existingTables = tables?.map(t => t.table_name) || []
    const missingTables = expectedTables.filter(table => !existingTables.includes(table))
    
    // Check treatments table specifically
    const treatmentsColumns = schemaInfo.treatments?.columns?.map((c: any) => c.column_name) || []
    const expectedTreatmentColumns = [
      'id', 'name', 'description', 'base_price', 'duration', 
      'category_id', 'is_active', 'requires_consent', 'consent_text',
      'created_at', 'updated_at'
    ]
    const missingTreatmentColumns = expectedTreatmentColumns.filter(col => !treatmentsColumns.includes(col))
    
    const result = {
      success: missingTables.length === 0 && missingTreatmentColumns.length === 0,
      tables: schemaInfo,
      missingTables,
      missingTreatmentColumns,
      recommendations: []
    }
    
    // Add recommendations
    if (missingTables.length > 0) {
      result.recommendations.push(`Create missing tables: ${missingTables.join(', ')}`)
    }
    
    if (missingTreatmentColumns.length > 0) {
      result.recommendations.push(`Add missing columns to treatments table: ${missingTreatmentColumns.join(', ')}`)
    }
    
    if (result.success) {
      result.recommendations.push('Database schema looks good!')
    }
    
    console.log('✅ [SCHEMA] Schema check completed')
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('❌ [SCHEMA] Error checking schema:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}
