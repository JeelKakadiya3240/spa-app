import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('🚪 Sign out request received')
    
    const supabase = createClient()
    
    // Sign out from Supabase Auth
    const { error } = await supabase.auth.signOut()
    
    if (error) {
      console.error('❌ Sign out error:', error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }
    
    console.log('✅ Sign out successful')
    
    return NextResponse.json({
      success: true,
      message: 'Signed out successfully'
    })
    
  } catch (error) {
    console.error('❌ Sign out API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
