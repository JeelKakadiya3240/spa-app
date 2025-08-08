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
          status: error ? 'error' : 'ok',
          error: error?.message
        })
      } catch (err) {
        tableResults.push({
          table,
          status: 'error',
          error: 'Table access failed'
        })
      }
    }

    const hasErrors = tableResults.some(result => result.status === 'error')

    return NextResponse.json({
      status: hasErrors ? 'error' : 'success',
      message: hasErrors ? 'Some database issues detected' : 'Database is working properly',
      details: {
        connection: 'ok',
        tables: tableResults
      }
    })

  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'Database check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
