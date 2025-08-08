import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

function clearPartitionedCookie(res: NextResponse, name: string) {
  res.cookies.set({
    name,
    value: '',
    maxAge: 0,
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    // @ts-expect-error Partitioned is supported in serializer
    partitioned: true,
  })
}

export async function POST(request: NextRequest) {
  try {
    const response = NextResponse.json({ success: true })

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

    // Clear our custom cookies
    clearPartitionedCookie(response, 'spa-auth-verified')
    clearPartitionedCookie(response, 'spa-user-id')
    clearPartitionedCookie(response, 'spa-user-role')
    clearPartitionedCookie(response, 'spa-session')

    return response
  } catch (error) {
    console.error('❌ Sign out error:', error)
    return NextResponse.json({ success: false, error: 'Sign out failed' }, { status: 500 })
  }
}
