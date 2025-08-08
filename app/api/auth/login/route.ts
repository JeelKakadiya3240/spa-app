import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/service-role'
import { isDevelopmentMode, mockAuth } from '@/lib/dev-mode'

export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Use POST /api/auth/login with { email, password } to sign in.",
    developmentMode: isDevelopmentMode(),
    example: {
      email: "admin@jsospa.com",
      password: "password123"
    },
    method: "GET"
  })
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Use mock authentication in development mode
    if (isDevelopmentMode()) {
      console.log('🔧 API using mock authentication in development mode')
      const result = await mockAuth.signIn(email, password)
      
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 401 }
        )
      }

      return NextResponse.json({
        success: true,
        user: result.user,
        message: 'Mock login successful',
        developmentMode: true
      })
    }

    // Production authentication with Supabase
    const supabase = createClient()

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password: password
    })

    if (authError || !authData.user) {
      console.error('❌ Supabase auth error:', authError)
      return NextResponse.json(
        { success: false, error: authError?.message || 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Get user profile using service role client
    const serviceClient = createServiceRoleClient()
    const { data: profile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('id', authData.user.id)
      .eq('is_active', true)
      .single()

    if (profileError || !profile) {
      console.error('❌ Profile fetch error:', profileError)
      return NextResponse.json(
        { success: false, error: 'User profile not found or inactive' },
        { status: 404 }
      )
    }

    console.log('✅ Production login successful for:', profile.email)

    return NextResponse.json({
      success: true,
      user: profile,
      message: 'Production login successful',
      developmentMode: false
    })

  } catch (error) {
    console.error('❌ Unhandled Login Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'An unexpected error occurred during login'
      },
      { status: 500 }
    )
  }
}
