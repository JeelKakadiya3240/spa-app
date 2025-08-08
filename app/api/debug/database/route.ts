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
        details: connectionError.message
      })
    }

    // Test table existence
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

    return NextResponse.json({
      status: 'success',
      message: 'Database connection successful',
      connection: 'Connected',
      tables: tableResults
    })

  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'Database check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
