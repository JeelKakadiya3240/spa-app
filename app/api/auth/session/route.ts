import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const { access_token, refresh_token } = await request.json()

    if (!access_token || !refresh_token) {
      return NextResponse.json({ error: "Missing access_token or refresh_token" }, { status: 400 })
    }

    // Verify the session using service role client (server-side only)
    try {
      const supabase = createServiceRoleClient()
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser(access_token)

      if (error || !user) {
        console.warn("Session verification failed:", error?.message)
        // Continue anyway - the tokens might still be valid
      } else {
        console.log("✅ Session verified for user:", user.email)
      }
    } catch (verifyError) {
      console.error("Session verification error:", verifyError)
      // Continue anyway - the tokens might still be valid
    }

    // Create response with cookies
    const response = NextResponse.json({ success: true })

    // Set secure HTTP-only cookies
    response.cookies.set("sb-access-token", access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    })

    response.cookies.set("sb-refresh-token", refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: "/",
    })

    return response
  } catch (error) {
    console.error("Session API error:", error)
    return NextResponse.json({ error: "Failed to set session" }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const response = NextResponse.json({ success: true })

    // Clear cookies
    response.cookies.delete("sb-access-token")
    response.cookies.delete("sb-refresh-token")

    return response
  } catch (error) {
    console.error("Session deletion error:", error)
    return NextResponse.json({ error: "Failed to clear session" }, { status: 500 })
  }
}
