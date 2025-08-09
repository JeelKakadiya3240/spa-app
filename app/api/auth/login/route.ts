import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"

function createSupabaseWithCookieBridge(request: NextRequest, cookieTarget: NextResponse) {
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      /**
       * Important: set cookies on the response object we’ll return.
       * This ensures the browser receives Set-Cookie headers on login.
       */
      setAll(cookies) {
        cookies.forEach(({ name, value, options }) => {
          cookieTarget.cookies.set(name, value, options)
        })
      },
    },
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const { email: emailRaw, password: passwordRaw } = body ?? {}

    // Validate inputs
    if (!emailRaw || typeof emailRaw !== "string") {
      return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 })
    }
    if (!passwordRaw || typeof passwordRaw !== "string") {
      return NextResponse.json({ success: false, error: "Password is required" }, { status: 400 })
    }

    const email = emailRaw.trim().toLowerCase()
    const password = passwordRaw.trim()
    if (!email) return NextResponse.json({ success: false, error: "Email cannot be empty" }, { status: 400 })
    if (!password) return NextResponse.json({ success: false, error: "Password cannot be empty" }, { status: 400 })
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ success: false, error: "Please enter a valid email address" }, { status: 400 })
    }

    // 1) Prepare a response we can attach cookies to
    const cookieCarrier = NextResponse.next()

    // 2) Create a Supabase server client with cookie bridge
    const supabase = createSupabaseWithCookieBridge(request, cookieCarrier)

    // 3) Perform server-side sign-in; cookies will be set on cookieCarrier
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError || !authData?.user || !authData?.session) {
      return NextResponse.json(
        { success: false, error: authError?.message || "Authentication failed" },
        { status: 401 },
      )
    }

    // 4) Load or create the user profile via RLS as the signed-in user
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single()

    let ensuredProfile = profile

    // If profile is missing, try to create a minimal one for the new user
    if (profileError && (profileError as any).code === "PGRST116") {
      const { data: newProfile, error: createError } = await supabase
        .from("user_profiles")
        .insert({
          id: authData.user.id,
          email,
          full_name: authData.user.email?.split("@")[0] || "User",
          role: "staff",
          is_active: true,
          view_all_locations: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (createError) {
        // Build JSON response and copy cookies already set by supabase
        const jsonRes = NextResponse.json({ success: false, error: "Failed to create user profile" }, { status: 500 })
        cookieCarrier.cookies.getAll().forEach((c) => jsonRes.cookies.set(c.name, c.value, c.options))
        return jsonRes
      }

      ensuredProfile = newProfile
    }

    if (!ensuredProfile) {
      const jsonRes = NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
      cookieCarrier.cookies.getAll().forEach((c) => jsonRes.cookies.set(c.name, c.value, c.options))
      return jsonRes
    }

    if (!ensuredProfile.is_active) {
      const jsonRes = NextResponse.json({ success: false, error: "User account is inactive" }, { status: 403 })
      cookieCarrier.cookies.getAll().forEach((c) => jsonRes.cookies.set(c.name, c.value, c.options))
      return jsonRes
    }

    // 5) Success: return JSON and include any Set-Cookie headers from cookieCarrier
    const jsonRes = NextResponse.json({
      success: true,
      user: authData.user,
      profile: ensuredProfile,
      // Do not expose full session token to client logs; session presence is enough
    })
    cookieCarrier.cookies.getAll().forEach((c) => jsonRes.cookies.set(c.name, c.value, c.options))
    return jsonRes
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
