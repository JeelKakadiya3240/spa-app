import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

function clearCookie(res: NextResponse, name: string) {
  res.cookies.set({
    name,
    value: '',
    expires: new Date(0),
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  })
}

export async function POST(request: NextRequest) {
  try {
    const response = NextResponse.json({ success: true, message: "Signed out successfully" })

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set(name: string, value: string, options: CookieOptions) {
            response.cookies.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            response.cookies.set({ name, value: '', ...options })
          },
        },
      }
    )

    await supabase.auth.signOut()

    clearCookie(response, 'spa-auth-verified')
    clearCookie(response, 'spa-user-id')
    clearCookie(response, 'spa-user-role')

    return response
  } catch (error) {
    console.error('❌ Sign out error:', error)
    return NextResponse.json({ success: false, error: 'Sign out failed' }, { status: 500 })
  }
}
