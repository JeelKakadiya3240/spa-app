import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"

/**
 * Returns the current authenticated user's active profile (server-visible via cookies).
 * 401: no session, 403: inactive, 404: no profile.
 */
function createSupabaseForRequest(request: NextRequest) {
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll() {
        // No need to set cookies for a GET that only reads session.
      },
    },
  })
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createSupabaseForRequest(request)
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError || !session) {
      return NextResponse.json({ success: false, error: "No active session" }, { status: 401 })
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", session.user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    if (!profile.is_active) {
      return NextResponse.json({ success: false, error: "User account is inactive" }, { status: 403 })
    }

    return NextResponse.json({ success: true, user: profile })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
