import { NextRequest, NextResponse } from 'next/server'
import { serverSignIn } from '@/lib/server-auth'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({
        success: false,
        error: 'Email and password are required'
      }, { status: 400 })
    }

    console.log('🔐 Debug API: Testing authentication for:', email)

    const result = await serverSignIn(email, password)

    return NextResponse.json(result)

  } catch (error) {
    console.error('❌ Debug auth API error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      step: 'api_error',
      details: error
    }, { status: 500 })
  }
}
