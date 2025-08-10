import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

export async function GET(request: NextRequest) {
  const cookiesToSet: { name: string; value: string; options?: any }[] = []

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => {
          cookies.forEach(({ name, value, options }) => cookiesToSet.push({ name, value, options }))
        },
      },
    },
  )

  const { data, error } = await supabase.auth.getUser()

  if (error || !data?.user) {
    const res = NextResponse.json({ success: false, error: "No active session" }, { status: 401 })
    cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
    return res
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id,role,is_active,full_name,email")
    .eq("id", data.user.id)
    .maybeSingle()

  if (profile && profile.is_active === false) {
    const res = NextResponse.json({ success: false, error: "Inactive profile" }, { status: 403 })
    cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
    return res
  }

  const res = NextResponse.json({ success: true, user: profile ?? data.user })
  cookiesToSet.forEach((c) => res.cookies.set(c.name, c.value, c.options))
  return res
}
