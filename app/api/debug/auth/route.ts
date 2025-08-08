import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    
    console.log('🔍 DEBUG: Starting auth debug for:', email)
    
    const supabase = createClient()
    
    // Step 1: Test Supabase connection
    console.log('🔍 DEBUG: Testing Supabase connection...')
    const { data: connectionTest, error: connectionError } = await supabase
      .from('user_profiles')
      .select('count')
      .limit(1)
    
    if (connectionError) {
      console.error('❌ DEBUG: Supabase connection failed:', connectionError)
      return NextResponse.json({
        success: false,
        step: 'connection',
        error: connectionError.message,
        details: connectionError
      })
    }
    
    console.log('✅ DEBUG: Supabase connection successful')
    
    // Step 2: Check if user exists in user_profiles
    console.log('🔍 DEBUG: Checking user profile...')
    const { data: userProfile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase())
      .single()
    
    if (profileError) {
      console.error('❌ DEBUG: User profile not found:', profileError)
      return NextResponse.json({
        success: false,
        step: 'profile_check',
        error: 'User profile not found',
        details: profileError,
        suggestion: 'User may not exist in user_profiles table'
      })
    }
    
    console.log('✅ DEBUG: User profile found:', {
      id: userProfile.id,
      email: userProfile.email,
      role: userProfile.role,
      is_active: userProfile.is_active
    })
    
    // Step 3: Check if user is active
    if (!userProfile.is_active) {
      console.warn('⚠️ DEBUG: User account is inactive')
      return NextResponse.json({
        success: false,
        step: 'active_check',
        error: 'User account is inactive',
        userProfile: userProfile
      })
    }
    
    // Step 4: Test Supabase Auth
    console.log('🔍 DEBUG: Testing Supabase Auth...')
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase(),
      password: password
    })
    
    if (authError) {
      console.error('❌ DEBUG: Supabase Auth failed:', authError)
      return NextResponse.json({
        success: false,
        step: 'auth',
        error: authError.message,
        details: authError,
        userProfile: userProfile,
        suggestion: 'Check if user exists in Supabase Auth or password is correct'
      })
    }
    
    console.log('✅ DEBUG: Supabase Auth successful:', {
      userId: authData.user?.id,
      email: authData.user?.email
    })
    
    // Step 5: Check session
    console.log('🔍 DEBUG: Checking session...')
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError) {
      console.error('❌ DEBUG: Session error:', sessionError)
      return NextResponse.json({
        success: false,
        step: 'session',
        error: sessionError.message,
        details: sessionError
      })
    }
    
    console.log('✅ DEBUG: Session check successful')
    
    // Sign out to clean up
    await supabase.auth.signOut()
    
    return NextResponse.json({
      success: true,
      message: 'All authentication steps passed',
      userProfile: userProfile,
      authUser: {
        id: authData.user?.id,
        email: authData.user?.email
      },
      steps: [
        '✅ Supabase connection',
        '✅ User profile found',
        '✅ User is active',
        '✅ Supabase Auth successful',
        '✅ Session created'
      ]
    })
    
  } catch (error) {
    console.error('❌ DEBUG: Unexpected error:', error)
    return NextResponse.json({
      success: false,
      step: 'unexpected',
      error: error instanceof Error ? error.message : 'Unknown error',
      details: error
    })
  }
}
