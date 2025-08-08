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
        success: false,
        error: 'Database connection failed',
        details: connectionError
      })
    }

    // Test user profiles table
    const { data: users, error: usersError } = await supabase
      .from('user_profiles')
      .select('id, email, role, is_active')
      .limit(5)

    if (usersError) {
      return NextResponse.json({
        success: false,
        error: 'Failed to query user_profiles',
        details: usersError
      })
    }

    return NextResponse.json({
      success: true,
      connection: 'OK',
      userCount: users?.length || 0,
      sampleUsers: users || []
    })

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Database test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
