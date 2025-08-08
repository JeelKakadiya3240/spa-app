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
    
    // Step 2: Check database schema
    console.log('🔍 DEBUG: Checking database schema...')
    const { data: schemaTest, error: schemaError } = await supabase
      .from('user_profiles')
      .select('id, email, full_name, first_name, last_name, role, is_active, created_at')
      .limit(1)
    
    if (schemaError) {
      console.error('❌ DEBUG: Schema check failed:', schemaError)
      return NextResponse.json({
        success: false,
        step: 'schema_check',
        error: schemaError.message,
        details: schemaError
      })
    }
    
    console.log('✅ DEBUG: Schema check successful')
    
    // Step 3: List all profiles for debugging
    console.log('🔍 DEBUG: Fetching all user profiles...')
    const { data: allProfiles, error: allProfilesError } = await supabase
      .from('user_profiles')
      .select('id, email, full_name, first_name, last_name, role, is_active')
      .limit(10)
    
    console.log('🔍 DEBUG: All profiles in database:', allProfiles)
    
    // Step 4: Check if specific user exists
    console.log('🔍 DEBUG: Checking for specific user profile...')
    const { data: userProfile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle()
    
    if (profileError) {
      console.error('❌ DEBUG: User profile query error:', profileError)
      return NextResponse.json({
        success: false,
        step: 'profile_check',
        error: 'User profile query failed',
        details: profileError,
        allProfiles: allProfiles,
        searchedEmail: email.toLowerCase().trim()
      })
    }
    
    if (!userProfile) {
      console.error('❌ DEBUG: User profile not found for email:', email.toLowerCase().trim())
      return NextResponse.json({
        success: false,
        step: 'profile_check',
        error: 'User profile not found',
        details: {
          searchedEmail: email.toLowerCase().trim(),
          availableEmails: allProfiles?.map(p => p.email) || []
        },
        allProfiles: allProfiles,
        suggestion: 'Check if email matches exactly or if user exists in user_profiles table'
      })
    }
    
    console.log('✅ DEBUG: User profile found:', {
      id: userProfile.id,
      email: userProfile.email,
      full_name: userProfile.full_name,
      role: userProfile.role,
      is_active: userProfile.is_active
    })
    
    // Step 5: Check if user is active
    if (!userProfile.is_active) {
      console.warn('⚠️ DEBUG: User account is inactive')
      return NextResponse.json({
        success: false,
        step: 'active_check',
        error: 'User account is inactive',
        userProfile: {
          id: userProfile.id,
          email: userProfile.email,
          full_name: userProfile.full_name,
          role: userProfile.role,
          is_active: userProfile.is_active,
          deactivated_at: userProfile.deactivated_at
        }
      })
    }
    
    // Step 6: Test Supabase Auth
    console.log('🔍 DEBUG: Testing Supabase Auth...')
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password: password
    })
    
    if (authError) {
      console.error('❌ DEBUG: Supabase Auth failed:', authError)
      return NextResponse.json({
        success: false,
        step: 'auth',
        error: authError.message,
        details: authError,
        userProfile: {
          id: userProfile.id,
          email: userProfile.email,
          full_name: userProfile.full_name,
          role: userProfile.role,
          is_active: userProfile.is_active
        },
        suggestion: 'User profile exists but Supabase Auth failed. Check if user exists in Supabase Auth or password is correct'
      })
    }
    
    console.log('✅ DEBUG: Supabase Auth successful:', {
      userId: authData.user?.id,
      email: authData.user?.email
    })
    
    // Step 7: Check session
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
      message: 'All authentication steps passed successfully!',
      userProfile: {
        id: userProfile.id,
        email: userProfile.email,
        full_name: userProfile.full_name,
        first_name: userProfile.first_name,
        last_name: userProfile.last_name,
        role: userProfile.role,
        is_active: userProfile.is_active,
        view_all_locations: userProfile.view_all_locations
      },
      authUser: {
        id: authData.user?.id,
        email: authData.user?.email
      },
      steps: [
        '✅ Supabase connection',
        '✅ Database schema check',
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
