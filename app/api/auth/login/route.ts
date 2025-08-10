import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"

type CookieRecord = { name: string; value: string; options?: any }

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const emailRaw = body?.email
    const passwordRaw = body?.password

    if (!emailRaw || typeof emailRaw !== "string") {
      return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 })
    }
    if (!passwordRaw || typeof passwordRaw !== "string") {
      return NextResponse.json({ success: false, error: "Password is required" }, { status: 400 })
    }

    const email = emailRaw.trim().toLowerCase()
    const password = passwordRaw.trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json({ success: false, error: "Please enter a valid email address" }, { status: 400 })
    }
    if (!password) {
      return NextResponse.json({ success: false, error: "Password cannot be empty" }, { status: 400 })
    }

    // Capture cookies Supabase wants to set, then apply them to the final JSON response.
    const cookiesToSet: CookieRecord[] = []

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookies) => {
            cookies.forEach(({ name, value, options }) => {
              cookiesToSet.push({ name, value, options })
            })
          },
        },
      },
    )

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError || !authData?.user || !authData?.session) {
      const res = NextResponse.json(
        { success: false, error: authError?.message || "Authentication failed" },
        { status: 401 },
      )
      cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
      return res
    }

    // Fetch or create profile as the signed-in user (respecting RLS)
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single()

    let ensuredProfile = profile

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
        const res = NextResponse.json({ success: false, error: "Failed to create user profile" }, { status: 500 })
        cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
        return res
      }

      ensuredProfile = newProfile
    }

    if (!ensuredProfile) {
      const res = NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
      cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
      return res
    }

    if (!ensuredProfile.is_active) {
      const res = NextResponse.json({ success: false, error: "User account is inactive" }, { status: 403 })
      cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
      return res
    }

    const res = NextResponse.json({
      success: true,
      user: authData.user,
      profile: {
        id: ensuredProfile.id,
        role: ensuredProfile.role,
        is_active: ensuredProfile.is_active,
        email: ensuredProfile.email,
        full_name: ensuredProfile.full_name,
      },
    })
    cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
    return res
  } catch (error) {
    const res = NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
    return res
  }
}
