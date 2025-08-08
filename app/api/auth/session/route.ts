import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/service-role'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user: authUser } } = await supabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 })
    }

    // Use service role to get full profile, bypassing RLS
    const serviceClient = createServiceRoleClient()
    const { data: profile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('id', authUser.id)
      .eq('is_active', true)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ success: false, error: 'User profile not found or inactive.' }, { status: 404 })
    }

    return NextResponse.json({ success: true, user: profile })
  } catch (error) {
    console.error('❌ Session API Error:', error)
    return NextResponse.json({ success: false, error: 'An internal server error occurred.' }, { status: 500 })
  }
}
