import type React from "react"
import "server-only"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createServerClient } from "@supabase/ssr"
import { AdminLayout } from "@/components/admin-layout"

// Ensure this layout is always dynamic so session is revalidated on refresh.
export const dynamic = "force-dynamic"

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
        // Read current cookies from the request
        getAll() {
          return cookieStore.getAll()
        },
        // IMPORTANT: Allow Supabase to set refreshed cookies on the response
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    },
  )

  // Authoritative guard using HttpOnly cookies (will refresh if needed)
  const { data, error } = await supabase.auth.getUser()
  const user = data?.user

  if (error || !user) {
    redirect("/login")
  }

  // Optional: enforce active profile
  // const { data: profile } = await supabase
  //   .from("user_profiles")
  //   .select("id,is_active")
  //   .eq("id", user.id)
  //   .single()
  // if (!profile?.is_active) redirect("/login")

  return <AdminLayout>{children}</AdminLayout>
}
