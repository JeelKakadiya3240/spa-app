import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'

export async function GET() {
  try {
    console.log('🔍 Testing database connection...')
    
    const supabase = createServiceRoleClient()
    
    // Test basic connection
    const { data: connectionTest, error: connectionError } = await supabase
      .from('user_profiles')
      .select('count')
      .limit(1)
    
    if (connectionError) {
      console.error('❌ Database connection failed:', connectionError)
      return NextResponse.json({
        success: false,
        error: 'Database connection failed',
        details: connectionError.message,
        step: 'connection_test'
      })
    }

    // Test critical tables exist
    const tables = ['user_profiles', 'locations', 'treatments', 'client_profiles']
    const tableResults = []
    
    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(1)
        
        tableResults.push({
          table,
          exists: !error,
          error: error?.message || null
        })
      } catch (err) {
        tableResults.push({
          table,
          exists: false,
          error: err instanceof Error ? err.message : 'Unknown error'
        })
      }
    }

    const allTablesExist = tableResults.every(result => result.exists)

    console.log('✅ Database check completed:', { allTablesExist, tableResults })

    return NextResponse.json({
      success: allTablesExist,
      message: allTablesExist ? 'All database tables accessible' : 'Some tables missing or inaccessible',
      details: {
        connection: 'OK',
        tables: tableResults
      }
    })

  } catch (error) {
    console.error('❌ Database check error:', error)
    return NextResponse.json({
      success: false,
      error: 'Database check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
