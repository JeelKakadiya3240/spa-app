import type React from "react"
import "server-only"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createServerClient } from "@supabase/ssr"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Create a Supabase server client that reads from HttpOnly cookies.
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        // No need to set cookies in a layout guard; we are only reading.
        setAll() {},
      },
    },
  )

  // Server-side authorization (authoritative).
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    // Authoritative redirect when not authenticated.
    redirect("/login")
  }

  // Optionally, you can fetch the active profile and enforce is_active here.
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id,is_active")
    .eq("id", session.user.id)
    .single()

  if (!profile?.is_active) {
    redirect("/login")
  }

  return <>{children}</>
}
