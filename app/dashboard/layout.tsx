import type React from "react"
import "server-only"

import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { AdminLayout } from "@/components/admin-layout"

/**
 * Authoritative guard for the dashboard segment:
 * - Always dynamic so a hard refresh re-checks auth.
 * - Reads session from HttpOnly cookies.
 * - Redirects to /login when no valid session.
 */
export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        // Layouts/pages can READ cookies; setting cookies is handled by middleware.
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {
          // no-op in RSC; middleware performs refresh and sets cookies
        },
      },
    },
  )

  const { data, error } = await supabase.auth.getUser()
  const user = data?.user

  if (error || !user) {
    redirect("/login")
  }

  // Optional: enforce active profile or role here if desired.
  return <AdminLayout>{children}</AdminLayout>
}
