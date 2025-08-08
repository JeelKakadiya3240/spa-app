import { createClient } from '@/lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('❌ Signout Error:', error)
      return NextResponse.json({ success: false, error: 'Failed to sign out.' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('❌ Unhandled Signout Error:', error)
    return NextResponse.json({ success: false, error: 'An internal server error occurred.' }, { status: 500 })
  }
}
