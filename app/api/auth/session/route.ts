import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/service-role'
import { isDevelopmentMode, mockAuth } from '@/lib/dev-mode'

export async function GET() {
  try {
    // Use mock session in development mode
    if (isDevelopmentMode()) {
      console.log('🔧 API using mock session in development mode')
      const result = await mockAuth.getCurrentUser()
      
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error || 'No mock session found' },
          { status: 401 }
        )
      }

      return NextResponse.json({
        success: true,
        user: result.user,
        message: 'Mock session retrieved',
        developmentMode: true
      })
    }

    // Production session check with Supabase
    const supabase = createClient()
    
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError || !session?.user) {
      return NextResponse.json(
        { success: false, error: 'No active session' },
        { status: 401 }
      )
    }

    // Get user profile using service role client
    const serviceClient = createServiceRoleClient()
    const { data: profile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('id', session.user.id)
      .eq('is_active', true)
      .single()

    if (profileError || !profile) {
      console.error('❌ Profile fetch error:', profileError)
      return NextResponse.json(
        { success: false, error: 'User profile not found or inactive' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      user: profile,
      message: 'Production session retrieved',
      developmentMode: false
    })

  } catch (error) {
    console.error('❌ Session check error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Session check failed'
      },
      { status: 500 }
    )
  }
}
