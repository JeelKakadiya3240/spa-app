import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isDevelopmentMode, mockAuth } from '@/lib/dev-mode'

export async function POST(request: NextRequest) {
  try {
    // Use mock signout in development mode
    if (isDevelopmentMode()) {
      console.log('🔧 API using mock signout in development mode')
      await mockAuth.signOut()
      
      return NextResponse.json({
        success: true,
        message: 'Mock signout successful',
        developmentMode: true
      })
    }

    // Production signout with Supabase
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('❌ Signout error:', error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Production signout successful',
      developmentMode: false
    })

  } catch (error) {
    console.error('❌ Unhandled signout error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'An unexpected error occurred during signout'
      },
      { status: 500 }
    )
  }
}
