import { NextRequest, NextResponse } from 'next/server'
import { debugAuthentication } from '@/lib/server-auth'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({
        success: false,
        error: 'Email and password are required',
        step: 'validation'
      }, { status: 400 })
    }

    console.log('🔐 [API] Debug authentication request for:', email)

    const result = await debugAuthentication(email, password)

    console.log('🔐 [API] Debug authentication result:', {
      success: result.success,
      step: result.step,
      hasUser: !!result.user
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('❌ [API] Debug auth error:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown server error',
      step: 'server_error',
      details: error
    }, { status: 500 })
  }
}

export async function GET() {
  try {
    // Simple health check for the auth system
    return NextResponse.json({
      success: true,
      message: 'Authentication debug API is working',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
