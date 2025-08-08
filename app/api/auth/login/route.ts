import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/service-role'

export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Use POST /api/auth/login with { email, password } to sign in.",
    example: {
      email: "user@example.com",
      password: "••••••••"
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

    const supabase = createClient()

    // Authenticate with Supabase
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

    console.log('✅ Login successful for:', profile.email)

    return NextResponse.json({
      success: true,
      user: profile,
      message: 'Login successful'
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
