import type React from "react"
import "server-only"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createServerClient } from "@supabase/ssr"
import { AdminLayout } from "@/components/admin-layout"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        // We don't need to set cookies during the guard read.
        setAll: () => {},
      },
    },
  )

  // Authoritative guard: if no user, redirect to login.
  const { data: userRes, error } = await supabase.auth.getUser()

  if (error || !userRes?.user) {
    redirect("/login")
  }

  // Optional profile enforcement (uncomment if needed):
  // const { data: profile } = await supabase
  //   .from("user_profiles")
  //   .select("id,is_active")
  //   .eq("id", userRes.user.id)
  //   .single()
  // if (!profile?.is_active) redirect("/login")

  return <AdminLayout>{children}</AdminLayout>
}
