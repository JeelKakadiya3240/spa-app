import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()

    // Test basic connection
    const { data: connectionTest, error: connectionError } = await supabase
      .from('user_profiles')
      .select('count')
      .limit(1)

    if (connectionError) {
      return NextResponse.json({
        status: 'error',
        message: 'Database connection failed',
        error: connectionError.message,
        details: connectionError
      })
    }

    // Test key tables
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
          status: error ? 'error' : 'success',
          error: error?.message,
          hasData: data && data.length > 0
        })
      } catch (err) {
        tableResults.push({
          table,
          status: 'error',
          error: err instanceof Error ? err.message : 'Unknown error'
        })
      }
    }

    const allTablesWorking = tableResults.every(result => result.status === 'success')

    return NextResponse.json({
      status: allTablesWorking ? 'success' : 'warning',
      message: allTablesWorking ? 'Database is working properly' : 'Some database issues detected',
      connection: 'Connected',
      tables: tableResults,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Database debug error:', error)
    return NextResponse.json({
      status: 'error',
      message: 'Database check failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
}
