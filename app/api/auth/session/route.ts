import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Session check request')
    
    const supabase = createClient()
    
    // Get current session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError) {
      console.error('❌ Session error:', sessionError)
      return NextResponse.json(
        { success: false, error: sessionError.message },
        { status: 401 }
      )
    }
    
    if (!session || !session.user) {
      console.log('❌ No active session')
      return NextResponse.json(
        { success: false, error: 'No active session' },
        { status: 401 }
      )
    }
    
    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', session.user.email?.toLowerCase())
      .eq('is_active', true)
      .maybeSingle()
    
    if (profileError) {
      console.error('❌ Profile fetch error:', profileError)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch user profile' },
        { status: 500 }
      )
    }
    
    if (!profile) {
      console.log('❌ No user profile found')
      return NextResponse.json(
        { success: false, error: 'User profile not found or inactive' },
        { status: 404 }
      )
    }
    
    console.log('✅ Session valid:', { 
      userId: profile.id, 
      email: profile.email, 
      role: profile.role 
    })
    
    return NextResponse.json({
      success: true,
      user: profile,
      session: {
        access_token: session.access_token,
        expires_at: session.expires_at
      }
    })
    
  } catch (error) {
    console.error('❌ Session API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
