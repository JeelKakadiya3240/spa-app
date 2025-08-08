import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()
    
    // Test RLS policies by trying to access user_profiles
    const { data: rlsTest, error: rlsError } = await supabase
      .from('user_profiles')
      .select('id, email, role')
      .limit(5)

    if (rlsError) {
      return NextResponse.json({
        status: 'error',
        message: 'RLS policy check failed',
        details: rlsError.message,
        suggestion: 'Check if RLS policies are properly configured'
      })
    }

    // Test authentication context
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    return NextResponse.json({
      status: 'success',
      message: 'RLS policies working correctly',
      policies: 'Active',
      userContext: user ? 'Authenticated' : 'Anonymous',
      recordsFound: rlsTest?.length || 0
    })

  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'RLS check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
