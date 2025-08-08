import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase'

export async function POST() {
  try {
    console.log('🔐 Processing sign out request...')
    
    const supabase = createServiceRoleClient()
    
    // Sign out from Supabase Auth
    const { error } = await supabase.auth.signOut()
    
    if (error) {
      console.error('❌ Sign out error:', error)
      return NextResponse.json({
        success: false,
        error: error.message
      }, { status: 400 })
    }
    
    console.log('✅ Sign out successful')
    
    // Create response
    const response = NextResponse.json({
      success: true,
      message: 'Signed out successfully'
    })
    
    // Clear any cookies (if we were using them)
    response.cookies.delete('spa_session')
    response.cookies.delete('spa_user')
    
    return response
    
  } catch (error) {
    console.error('❌ Sign out error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 })
  }
}
