import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isDevelopmentMode } from '@/lib/dev-mode'

export async function POST() {
  try {
    // In development mode, just return success (client handles localStorage cleanup)
    if (isDevelopmentMode()) {
      console.log('🔧 API using mock sign out in development mode')
      return NextResponse.json({
        success: true,
        message: 'Mock sign out successful',
        developmentMode: true
      })
    }

    // Production sign out with Supabase
    const supabase = createClient()
    
    const { error } = await supabase.auth.signOut()
    
    if (error) {
      console.error('❌ Sign out error:', error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Production sign out successful',
      developmentMode: false
    })

  } catch (error) {
    console.error('❌ Unhandled sign out error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Sign out failed'
      },
      { status: 500 }
    )
  }
}
