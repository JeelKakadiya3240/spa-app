import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'

export async function GET() {
  try {
    console.log('🔍 Testing authentication system...')
    
    const supabase = createServiceRoleClient()
    
    // Test 1: Check if we can access user profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('user_profiles')
      .select('id, email, role, is_active')
      .eq('is_active', true)
      .limit(10)
    
    if (profilesError) {
      console.error('❌ User profiles access failed:', profilesError)
      return NextResponse.json({
        success: false,
        error: 'Cannot access user profiles',
        details: profilesError.message,
        step: 'user_profiles_access'
      })
    }

    // Test 2: Check if admin user exists
    const { data: adminUser, error: adminError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', 'admin@jsospa.com')
      .eq('is_active', true)
      .maybeSingle()
    
    if (adminError) {
      console.error('❌ Admin user check failed:', adminError)
      return NextResponse.json({
        success: false,
        error: 'Admin user check failed',
        details: adminError.message,
        step: 'admin_user_check'
      })
    }

    // Test 3: Check Supabase Auth connection
    let authConnectionTest = { success: false, error: null }
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      authConnectionTest = {
        success: !authError,
        error: authError?.message || null
      }
    } catch (err) {
      authConnectionTest = {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown auth error'
      }
    }

    const results = {
      userProfilesAccess: !profilesError,
      userProfilesCount: profiles?.length || 0,
      adminUserExists: !!adminUser,
      adminUserDetails: adminUser ? {
        id: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
        is_active: adminUser.is_active
      } : null,
      authConnection: authConnectionTest.success,
      authError: authConnectionTest.error
    }

    const allTestsPassed = results.userProfilesAccess && results.adminUserExists && results.authConnection

    console.log('✅ Auth check completed:', results)

    return NextResponse.json({
      success: allTestsPassed,
      message: allTestsPassed ? 'Authentication system working correctly' : 'Authentication system has issues',
      details: results
    })

  } catch (error) {
    console.error('❌ Auth check error:', error)
    return NextResponse.json({
      success: false,
      error: 'Authentication check failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
