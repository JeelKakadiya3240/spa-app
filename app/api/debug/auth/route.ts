import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()
    
    // Test Supabase connection
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError) {
      return NextResponse.json({
        status: 'error',
        message: 'Authentication service error',
        details: userError.message
      })
    }

    // Test user profiles table access
    const { data: profiles, error: profileError } = await supabase
      .from('user_profiles')
      .select('id, email, role, is_active')
      .eq('is_active', true)
      .limit(3)

    if (profileError) {
      return NextResponse.json({
        status: 'error',
        message: 'User profiles access failed',
        details: profileError.message
      })
    }

    return NextResponse.json({
      status: 'success',
      message: 'Authentication system working correctly',
      supabaseAuth: 'Connected',
      userProfiles: 'Accessible',
      activeUsers: profiles?.length || 0,
      currentUser: user ? 'Authenticated' : 'Anonymous'
    })

  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'Authentication check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
