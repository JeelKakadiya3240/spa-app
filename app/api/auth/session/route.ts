import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get current auth user
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !authUser) {
      return NextResponse.json({ user: null, session: null })
    }
    
    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', authUser.email?.toLowerCase())
      .eq('is_active', true)
      .maybeSingle()

    if (profileError || !profile) {
      return NextResponse.json({ user: null, session: null })
    }
    
    // Get session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    return NextResponse.json({ 
      user: profile, 
      session: sessionError ? null : session 
    })
  } catch (error) {
    console.error('Session error:', error)
    return NextResponse.json({ user: null, session: null })
  }
}
